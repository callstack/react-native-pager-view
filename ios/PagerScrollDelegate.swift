import UIKit
#if SWIFT_PACKAGE
import react_native_pager_view
#endif

/**
 Scroll delegate used to control underlying TabView's collection view. It
 pages horizontally, as the vertical pager rotates it, and on iOS 15 through
 the scroll views it embeds (see `PagerViewIOS15Compat`).
 */
class PagerScrollDelegate: NSObject, UIScrollViewDelegate, UICollectionViewDelegate {
  weak var originalDelegate: UICollectionViewDelegate? {
    didSet {
      // Never proxy to ourselves: that makes `responds(to:)` recurse forever.
      if originalDelegate === self { originalDelegate = nil }
    }
  }
  weak var delegate: PagerViewProviderDelegate?
  /// Called once the pager has come to rest on a page, after `TabView`'s own
  /// handler has seen the same event. The page is the physical one, which a
  /// right-to-left layout mirrors.
  var onRest: ((Int) -> Void)?
  /// Whether the pager is on the page it was sent to, not between pages or passing one.
  var isOnSelectedPage: ((UIScrollView?) -> Bool)?
  /// Set when a slide or a drag starts, until the pager reports idle.
  var isIdleOwed = false
  /// Page the last rest was reported for, so a slide reports its arrival once.
  /// A scroll-end callback is the final word and reports anyway, since the page
  /// check downstream may have dropped the earlier one.
  private var lastRestedPage: Int?
  
  /// The collection view we already installed ourselves into. Identity, not
  /// `originalDelegate == nil`, is what tells us the install already ran:
  /// `originalDelegate` is weak and can go nil on its own.
  weak var installedCollectionView: UICollectionView?
  
  private var isQueryingOriginalDelegate = false
  
  private let handledSelectors: Set<Selector> = [
    #selector(scrollViewDidScroll(_:)),
    #selector(scrollViewWillBeginDragging(_:)),
    #selector(scrollViewWillBeginDecelerating(_:)),
    #selector(scrollViewDidEndDecelerating(_:)),
    #selector(scrollViewDidEndScrollingAnimation(_:)),
    #selector(scrollViewDidEndDragging(_:willDecelerate:)),
    #selector(collectionView(_:didEndDisplaying:forItemAt:)),
    #selector(collectionView(_:willDisplay:forItemAt:))
  ]
  
  func scrollViewDidScroll(_ scrollView: UIScrollView) {
    // UIKit starts some scrolls itself, such as VoiceOver's.
    if scrollView.animatedScrollTarget != nil {
      isIdleOwed = true
    }
    let pageSize = scrollView.frame.width
    let contentOffset = scrollView.contentOffset.x

    guard pageSize > 0 else { return }
    
    let offset = contentOffset.truncatingRemainder(dividingBy: pageSize) / pageSize
    let position = Int(round(contentOffset / pageSize - offset))
    
    delegate?.onPageScroll(position: position, offset: offset)
    originalDelegate?.scrollViewDidScroll?(scrollView)
    // A slide another command redirects lands after its last scroll-end
    // callback, and that callback arrives between pages, so the offset is the
    // only report left of that landing. A finger on the pager or a
    // deceleration means it is still on its way, and both end in a callback.
    if !scrollView.isTracking, !scrollView.isDecelerating {
      notifyRestOnPageBoundary(scrollView)
    }
    // A jump ends in no callback. iOS 15 cannot tell that a slide is still running.
    if #available(iOS 16, *) {
      emitIdleOnceSettled(scrollView, stoppedByUser: false)
    }
  }

  /// The only place that reports idle, on the selected page or where the user stopped.
  func emitIdleOnceSettled(_ scrollView: UIScrollView?, stoppedByUser: Bool) {
    guard isIdleOwed, scrollView?.animatedScrollTarget == nil else {
      return
    }
    // TabView can still move the pager in this pass. Keep the delegate, as React can free a hidden pager.
    DispatchQueue.main.async { [self, delegate] in
      guard isIdleOwed,
            scrollView?.isDragging != true,
            scrollView?.isDecelerating != true,
            scrollView?.animatedScrollTarget == nil,
            isOnSelectedPage?(scrollView) != false || (stoppedByUser && isOnPageBoundary(scrollView)) else {
        return
      }
      isIdleOwed = false
      // A slide can end a fraction off its page.
      if let scrollView, let (page, _) = nearestPage(in: scrollView) {
        delegate?.onPageScroll(position: page, offset: 0)
      }
      delegate?.onPageScrollStateChanged(state: .idle)
    }
  }

  /// A replaced collection view slides on out of sight, and its end is not the pager's.
  func leaveInstalledCollectionView() {
    installedCollectionView?.delegate = nil
  }

  /// A slide cut short by another command stops between pages, which is not a
  /// rest: the pager is still on its way somewhere.
  private func notifyRestOnPageBoundary(_ scrollView: UIScrollView, fromScrollEnd: Bool = false) {
    guard let (page, _) = nearestPage(in: scrollView) else {
      return
    }
    guard isOnPageBoundary(scrollView) else {
      lastRestedPage = nil
      return
    }
    guard fromScrollEnd || lastRestedPage != page else {
      return
    }
    lastRestedPage = page
    onRest?(page)
  }

  /// Whether the pager sits on a page rather than between two, within the
  /// rounding a scroll animation leaves behind.
  private func isOnPageBoundary(_ scrollView: UIScrollView?) -> Bool {
    guard let scrollView, let (_, pageSize) = nearestPage(in: scrollView) else {
      return false
    }
    let offsetInPage = abs(scrollView.contentOffset.x.truncatingRemainder(dividingBy: pageSize))
    return offsetInPage < 1 || pageSize - offsetInPage < 1
  }

  /// The page the scroll view is closest to and the page size it was measured
  /// against, or nil before the scroll view has a size.
  private func nearestPage(in scrollView: UIScrollView) -> (page: Int, pageSize: CGFloat)? {
    let pageSize = scrollView.frame.width
    guard pageSize > 0 else {
      return nil
    }
    return (Int(round(scrollView.contentOffset.x / pageSize)), pageSize)
  }
  
  func scrollViewWillBeginDragging(_ scrollView: UIScrollView) {
    scrollView.runningSlide = nil
    isIdleOwed = true
    delegate?.onPageScrollStateChanged(state: .dragging)
    originalDelegate?.scrollViewWillBeginDragging?(scrollView)
  }
  
  func scrollViewWillBeginDecelerating(_ scrollView: UIScrollView) {
    delegate?.onPageScrollStateChanged(state: .settling)
    originalDelegate?.scrollViewWillBeginDecelerating?(scrollView)
  }
  
  func scrollViewDidEndDecelerating(_ scrollView: UIScrollView) {
    emitIdleOnceSettled(scrollView, stoppedByUser: true)
    originalDelegate?.scrollViewDidEndDecelerating?(scrollView)
    notifyRestOnPageBoundary(scrollView, fromScrollEnd: true)
  }

  func scrollViewDidEndScrollingAnimation(_ scrollView: UIScrollView) {
    // A scroll that takes over clears the target first, so only a touch leaves one unreached.
    let stoppedByUser = scrollView.animatedScrollTarget.map { abs($0.x - scrollView.contentOffset.x) >= 1 } ?? false
    scrollView.animatedScrollTarget = nil
    scrollView.finishRunningSlide()
    // Slides are not tracked on iOS 15.
    if #unavailable(iOS 16) {
      isIdleOwed = true
    }
    emitIdleOnceSettled(scrollView, stoppedByUser: stoppedByUser)
    originalDelegate?.scrollViewDidEndScrollingAnimation?(scrollView)
    notifyRestOnPageBoundary(scrollView, fromScrollEnd: true)
  }

  func scrollViewDidEndDragging(_ scrollView: UIScrollView, willDecelerate decelerate: Bool) {
    if !decelerate {
      emitIdleOnceSettled(scrollView, stoppedByUser: true)
    }
    originalDelegate?.scrollViewDidEndDragging?(scrollView, willDecelerate: decelerate)
    if !decelerate {
      notifyRestOnPageBoundary(scrollView, fromScrollEnd: true)
    }
  }
  
  func collectionView(_ collectionView: UICollectionView, didEndDisplaying cell: UICollectionViewCell, forItemAt indexPath: IndexPath) {
    originalDelegate?.collectionView?(collectionView, didEndDisplaying: cell, forItemAt: indexPath)
  }
  
  func collectionView(_ collectionView: UICollectionView, willDisplay cell: UICollectionViewCell, forItemAt indexPath: IndexPath) {
    originalDelegate?.collectionView?(collectionView, willDisplay: cell, forItemAt: indexPath)
    Self.pageController(in: cell.contentView)?.reclaimWrappedViewIfOrphaned()
  }

  private static func pageController(in view: UIView) -> PageChildViewController? {
    if let controller = view.next as? PageChildViewController {
      return controller
    }
    for subview in view.subviews {
      if let controller = pageController(in: subview) {
        return controller
      }
    }
    return nil
  }
  
  override func responds(to aSelector: Selector!) -> Bool {
    if handledSelectors.contains(aSelector) { return true }
  
    // An analytics SDK may swizzle the collection view's delegate setter and
    // insert a proxy that forwards `responds(to:)` back to whatever it
    // replaced - this object. Querying `originalDelegate` then re-enters this
    // method through that proxy and overflows the stack. Report `false` for a
    // re-entrant query so the loop terminates; UIKit skips optional delegate
    // methods that answer `false`. Delegate callbacks are main-thread only.
    guard !isQueryingOriginalDelegate else { return false }
    isQueryingOriginalDelegate = true
    defer { isQueryingOriginalDelegate = false }
  
    return originalDelegate?.responds(to: aSelector) ?? false
  }
  
  override func forwardingTarget(for aSelector: Selector!) -> Any? {
    guard !handledSelectors.contains(aSelector) else { return nil }
    let target = originalDelegate
    return target === self ? nil : target
  }
}
