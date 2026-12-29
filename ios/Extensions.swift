import Foundation
import SwiftUI
import UIKit

/**
 Helper used to render UIView inside of SwiftUI.
 Uses UIViewControllerRepresentable to re-inject safe area insets
 that SwiftUI's .ignoresSafeArea() strips from child UIKit views
 */
struct RepresentableView: UIViewControllerRepresentable {
  var view: UIView?

  func makeUIViewController(context: Context) -> PageChildViewController {
    let viewController = PageChildViewController()
    viewController.wrappedView = view
    return viewController
  }

  func updateUIViewController(_ uiViewController: PageChildViewController, context: Context) {
    uiViewController.host(view)
  }
}

class PageChildViewController: UIViewController {
  private static let parentGestureRecognizerContainerSelector =
    NSSelectorFromString("_parentGestureRecognizerContainer")

  var wrappedView: UIView?
  private var isPropagatingSafeArea = false
  private var lastSafeAreaWrite: (target: UIEdgeInsets, safeArea: UIEdgeInsets)?

  override func viewDidLoad() {
    super.viewDidLoad()
    view.backgroundColor = .clear
    if let wrappedView {
      attach(wrappedView)
    }
  }

  /// A direct `setPage` borrows page views, so the old one may have moved already.
  func host(_ newView: UIView?) {
    guard newView !== wrappedView else {
      return
    }
    if let wrappedView, wrappedView.superview === viewIfLoaded {
      wrappedView.removeFromSuperview()
    }
    wrappedView = newView
    if let newView, isViewLoaded {
      attach(newView)
    }
  }

  /// SwiftUI can host one page in two controllers. When the newer one goes
  /// away, the page view is left without a parent, so take it back here.
  func reclaimWrappedViewIfOrphaned() {
    guard let wrappedView, wrappedView.superview == nil else {
      return
    }
    attach(wrappedView)
  }

  /// Moves a page view into this controller's view, together with the view
  /// controllers the page holds that another page host contains, such as a
  /// react-native-screens stack.
  ///
  /// Those controllers become children of the page's host when they mount,
  /// and nothing moves them afterwards. When SwiftUI hosts the page in another
  /// controller, UIKit raises `UIViewControllerHierarchyInconsistency` once
  /// the page enters a window under a controller that is not their parent.
  /// `addChild` raises the same exception while the page still sits in the
  /// old host's view, so the order is: controllers out, page out, controllers
  /// in, page in.
  ///
  /// Controllers that something other than a page host contains, or that
  /// have no parent, stay as they are. A controller without a parent passes
  /// UIKit's hierarchy check, and a react-native-screens stack adds itself to
  /// the closest controller when it enters a window.
  private func attach(_ pageView: UIView) {
    let moving = Self.outermostControllers(in: pageView).filter {
      $0.parent is PageChildViewController && $0.parent !== self
    }
    guard !moving.isEmpty else {
      view.addSubview(pageView)
      return
    }
    for controller in moving {
      controller.willMove(toParent: nil)
      controller.removeFromParent()
    }
    pageView.removeFromSuperview()
    // The callbacks above may have given a controller a new parent or taken
    // its view out of the page.
    let adopted = moving.filter {
      $0.parent == nil && $0.viewIfLoaded?.isDescendant(of: pageView) == true
    }
    for controller in adopted {
      addChild(controller)
    }
    view.addSubview(pageView)
    for controller in adopted {
      controller.didMove(toParent: self)
    }
  }

  /// The outermost view controllers whose views are `view` or inside it.
  private static func outermostControllers(in view: UIView) -> [UIViewController] {
    if let controller = view.next as? UIViewController, controller.viewIfLoaded === view {
      return [controller]
    }
    return view.subviews.flatMap(outermostControllers(in:))
  }

  override func viewDidLayoutSubviews() {
    super.viewDidLayoutSubviews()
    propagateSafeArea()
  }

  override func viewDidAppear(_ animated: Bool) {
    super.viewDidAppear(animated)
    resolveGestureRecognizerContainers()
  }

  override func viewSafeAreaInsetsDidChange() {
    super.viewSafeAreaInsetsDidChange()
    propagateSafeArea()
  }

  override func viewIsAppearing(_ animated: Bool) {
    super.viewIsAppearing(animated)
    followPagerUserInterfaceStyle()
  }

  /// SwiftUI pins this page's `userInterfaceStyle` with
  /// `setOverrideTraitCollection(_:forChild:)` when it creates the page and
  /// does not update it when the appearance changes, so dynamic colors inside
  /// the page keep resolving for the old style. Replace the pinned style with
  /// the pager's own, keeping the other traits SwiftUI set.
  ///
  /// Skips a page whose view is not loaded: reading `view` would load it, and
  /// `viewDidLoad` takes the page view from whichever controller hosts it now.
  /// `viewIsAppearing` covers that page once it loads.
  func followPagerUserInterfaceStyle() {
    guard isViewLoaded,
          let parent,
          let pinned = parent.overrideTraitCollection(forChild: self),
          pinned.userInterfaceStyle != .unspecified,
          let style = enclosingPagerView()?.traitCollection.userInterfaceStyle,
          style != .unspecified,
          pinned.userInterfaceStyle != style else {
      return
    }
    parent.setOverrideTraitCollection(
      UITraitCollection(traitsFrom: [pinned, UITraitCollection(userInterfaceStyle: style)]),
      forChild: self
    )
  }

  /// A SwiftUI host answers nil to its first `_parentGestureRecognizerContainer`
  /// query after the page appears, which leaves a touch synthesized in-process
  /// (Detox) without gesture recognizers. Asking first resolves the chain.
  private func resolveGestureRecognizerContainers() {
    let selector = Self.parentGestureRecognizerContainerSelector
    var visited = Set<ObjectIdentifier>()
    var container: AnyObject? = view
    while let current = container,
          current.responds(to: selector),
          visited.insert(ObjectIdentifier(current)).inserted {
      container = current.perform(selector)?.takeUnretainedValue()
    }
  }

  /// Makes this page's `safeAreaInsets` match the pager view's overlap with
  /// the screen safe area, so `contentInsetAdjustmentBehavior` on an embedded
  /// scroll view matches a list that is not inside `PagerView`.
  ///
  /// `additionalSafeAreaInsets` is *added* to what this controller already
  /// inherits. The hosting controller is a child of the RN screen, so the
  /// inherited top is often the full nav + search-bar inset even when React
  /// Native has already laid the pager out below the header. Copying
  /// `PagerViewProvider.safeAreaInsets` on top of that (or leaving the
  /// inherited value untouched when the pager's own top is 0) is the extra
  /// top inset in #1142. Negative values are required to subtract it.
  ///
  /// Do not walk to the nearest ancestor with a non-zero inset. That source
  /// is in the ancestor's own coordinate space and can track scroll offset
  /// (#1099).
  ///
  /// `additionalInsets(toReach:)` assumes UIKit applies the value written
  /// here. A page re-hosted by an iOS 18+ zoom transition can keep a fixed
  /// `safeAreaInsets` instead, so every pass subtracts the same gap again and
  /// the main thread loops forever (#1232). Ignore our own nested callback
  /// and write again only when the target or the page's actual safe area
  /// moved since the last write.
  ///
  /// UIKit clamps `safeAreaInsets` at 0, so an edge with a negative
  /// correction and a 0 inset hides the inherited value, and an unchanged
  /// sample there does not mean UIKit ignored the write. Clear those edges
  /// first to measure what is inherited, then correct from that. Skip edges
  /// whose target is 0: they are already correct, and clearing them on every
  /// pass would bypass the unchanged-sample guard for a stuck edge.
  private func propagateSafeArea() {
    guard !isPropagatingSafeArea else {
      return
    }
    let target = targetSafeAreaInsets()
    var insets = additionalInsets(toReach: target)
    if Self.insetsMatch(additionalSafeAreaInsets, insets) {
      return
    }
    if let unclamped = additionalInsetsWithoutClampedEdges(target: target) {
      writeAdditionalSafeAreaInsets(unclamped)
      insets = additionalInsets(toReach: target)
      if Self.insetsMatch(additionalSafeAreaInsets, insets) {
        return
      }
    } else if let lastWrite = lastSafeAreaWrite,
              Self.insetsMatch(lastWrite.target, target),
              Self.insetsMatch(lastWrite.safeArea, view.safeAreaInsets) {
      return
    }
    writeAdditionalSafeAreaInsets(insets)
    lastSafeAreaWrite = (target: target, safeArea: view.safeAreaInsets)
  }

  private func writeAdditionalSafeAreaInsets(_ insets: UIEdgeInsets) {
    isPropagatingSafeArea = true
    additionalSafeAreaInsets = insets
    isPropagatingSafeArea = false
  }

  /// `additionalSafeAreaInsets` with every clamped edge (negative correction,
  /// 0 actual inset, non-zero target) set to 0, or nil when no edge is
  /// clamped.
  private func additionalInsetsWithoutClampedEdges(target: UIEdgeInsets) -> UIEdgeInsets? {
    func unclamped(_ additional: CGFloat, _ actual: CGFloat, _ target: CGFloat) -> CGFloat {
      additional < -0.5 && actual <= 0.5 && target > 0.5 ? 0 : additional
    }
    let current = additionalSafeAreaInsets
    let actual = view.safeAreaInsets
    let rebased = UIEdgeInsets(
      top: unclamped(current.top, actual.top, target.top),
      left: unclamped(current.left, actual.left, target.left),
      bottom: unclamped(current.bottom, actual.bottom, target.bottom),
      right: unclamped(current.right, actual.right, target.right)
    )
    return rebased == current ? nil : rebased
  }

  private static func insetsMatch(_ lhs: UIEdgeInsets, _ rhs: UIEdgeInsets) -> Bool {
    abs(lhs.top - rhs.top) <= 0.5
      && abs(lhs.left - rhs.left) <= 0.5
      && abs(lhs.bottom - rhs.bottom) <= 0.5
      && abs(lhs.right - rhs.right) <= 0.5
  }

  private func additionalInsets(toReach target: UIEdgeInsets) -> UIEdgeInsets {
    let inherited = UIEdgeInsets(
      top: view.safeAreaInsets.top - additionalSafeAreaInsets.top,
      left: view.safeAreaInsets.left - additionalSafeAreaInsets.left,
      bottom: view.safeAreaInsets.bottom - additionalSafeAreaInsets.bottom,
      right: view.safeAreaInsets.right - additionalSafeAreaInsets.right
    )
    return UIEdgeInsets(
      top: target.top - inherited.top,
      left: target.left - inherited.left,
      bottom: target.bottom - inherited.bottom,
      right: target.right - inherited.right
    )
  }

  private func targetSafeAreaInsets() -> UIEdgeInsets {
    guard let pager = enclosingPagerView() else {
      return view.window.map { overlap(of: view, withSafeAreaIn: $0) } ?? .zero
    }
    let container = screenView(from: pager) ?? pager.window ?? pager
    return overlap(of: pager, withSafeAreaIn: container)
  }

  private func enclosingPagerView() -> UIView? {
    var current = view.superview
    while let candidate = current {
      if candidate is PagerViewProvider {
        return candidate
      }
      current = candidate.superview
    }
    return nil
  }

  /// The RN screen view controller — not `PageChildViewController` (this) and
  /// not the pager's `UIHostingController`, both of which sit in the SwiftUI
  /// subtree and do not own the navigation/search-bar safe area.
  private func screenView(from pager: UIView) -> UIView? {
    var responder: UIResponder? = pager
    while let current = responder {
      if let controller = current as? UIViewController,
         !(controller is PageChildViewController),
         !(controller is UIHostingController<PagerView>) {
        return controller.view
      }
      responder = current.next
    }
    return nil
  }

  private func overlap(of child: UIView, withSafeAreaIn container: UIView) -> UIEdgeInsets {
    guard child.bounds.width > 0, child.bounds.height > 0 else {
      return .zero
    }
    let safe = container.safeAreaLayoutGuide.layoutFrame
    let frame = child.convert(child.bounds, to: container)
    return UIEdgeInsets(
      top: max(0, safe.minY - frame.minY),
      left: max(0, safe.minX - frame.minX),
      bottom: max(0, frame.maxY - safe.maxY),
      right: max(0, frame.maxX - safe.maxX)
    )
  }
}

extension UIView {
  func pinEdges(to other: UIView) {
    NSLayoutConstraint.activate([
      leadingAnchor.constraint(equalTo: other.leadingAnchor),
      trailingAnchor.constraint(equalTo: other.trailingAnchor),
      topAnchor.constraint(equalTo: other.topAnchor),
      bottomAnchor.constraint(equalTo: other.bottomAnchor)
    ])
  }

  var firstResponderInHierarchy: UIView? {
    if isFirstResponder {
      return self
    }
    for subview in subviews {
      if let responder = subview.firstResponderInHierarchy {
        return responder
      }
    }
    return nil
  }
}

extension UIHostingController {
  convenience public init(rootView: Content, ignoreSafeArea: Bool) {
    self.init(rootView: rootView)

    if ignoreSafeArea {
      disableSafeArea()
    }
  }

  /// Disables safe area insets by dynamically subclassing the hosting controller's view
  /// and overriding safeAreaInsets to return .zero.
  func disableSafeArea() {
    guard let viewClass = object_getClass(view) else { return }

    let viewSubclassName = String(cString: class_getName(viewClass)).appending("_IgnoreSafeArea")
    if let viewSubclass = NSClassFromString(viewSubclassName) {
      object_setClass(view, viewSubclass)
    }
    else {
      guard let viewClassNameUtf8 = (viewSubclassName as NSString).utf8String else { return }
      guard let viewSubclass = objc_allocateClassPair(viewClass, viewClassNameUtf8, 0) else { return }

      if let method = class_getInstanceMethod(UIView.self, #selector(getter: UIView.safeAreaInsets)) {
        let safeAreaInsets: @convention(block) (AnyObject) -> UIEdgeInsets = { _ in
          return .zero
        }
        class_addMethod(viewSubclass, #selector(getter: UIView.safeAreaInsets), imp_implementationWithBlock(safeAreaInsets), method_getTypeEncoding(method))
      }

      objc_registerClassPair(viewSubclass)
      object_setClass(view, viewSubclass)
    }
  }
}
