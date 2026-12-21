import { enableScreens } from 'react-native-screens';
// run this before any screen render(usually in App.js)
enableScreens();

import * as React from 'react';
import {
  StyleSheet,
  Text,
  ScrollView,
  Platform,
  Pressable,
  View,
  I18nManager,
  DevSettings,
  Keyboard,
  StatusBar,
} from 'react-native';
import {
  CommonActions,
  DefaultTheme,
  getActionFromState,
  NavigationContainer,
  useNavigation,
  type LinkingOptions,
  type ParamListBase,
  type Theme,
} from '@react-navigation/native';
import { BasicPagerViewExample } from './BasicPagerViewExample';
import { KeyboardExample } from './KeyboardExample';
import { KeyboardDismissModeExample } from './KeyboardDismissModeExample';
import { MemoPagesExample } from './MemoPagesExample';
import { OnPageScrollExample } from './OnPageScrollExample';
import { OnPageSelectedExample } from './OnPageSelectedExample';
import { ScrollablePagerViewExample } from './ScrollablePagerViewExample';
import { ScrollViewInsideExample } from './ScrollViewInsideExample';
import HeadphonesCarouselExample from './HeadphonesCarouselExample';
import PaginationDotsExample from './PaginationDotsExample';
import { NestedPagerView } from './NestedPagerView';
import TabBarIconExample from './tabView/TabBarIconExample';
import CustomTabBarExample from './tabView/CustomTabBarExample';
import CoverflowExample from './tabView/CoverflowExample';
import { TabViewInsideScrollViewExample } from './tabView/TabViewInsideScrollViewExample';
import ReanimatedOnPageScrollExample from './ReanimatedOnPageScrollExample';
import { MaterialTopBarExample } from './MaterialTopTabExample';
import {
  createNativeStackNavigator,
  type NativeStackNavigationOptions,
} from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PagerHookExample } from './PagerHookExample';
import { LazyPagerViewExample } from './LazyPagerViewExample';
import { NativeDriverEventsExample } from './NativeDriverEventsExample';
import { NestedHorizontalScrollViewExample } from './NestedHorizontalScrollViewExample';
import { SetPageAnimationExample } from './SetPageAnimationExample';
import { YieldToNestedGesturesExample } from './YieldToNestedGesturesExample';
import {
  Issue1050BackGestureRepro,
  Issue1050NestedStackBackGestureRepro,
} from './gh-issues/Issue1050BackGestureRepro';
import { Issue1096KeyboardShrinkRepro } from './gh-issues/Issue1096KeyboardShrinkRepro';
import { Issue1098NestedPagerRepro } from './gh-issues/Issue1098NestedPagerRepro';
import { Issue1099SafeAreaRepro } from './gh-issues/Issue1099SafeAreaRepro';
import {
  Issue1083ModalSetPageExample,
  ModalSetPageModalScreen,
} from './gh-issues/Issue1083ModalSetPageExample';
import {
  Issue1142PlainListScreen,
  Issue1142PagerListScreen,
  Issue1142SearchBarInsetRepro,
} from './gh-issues/Issue1142SearchBarInsetRepro';
import { Issue1154PageChangeFocusRepro } from './gh-issues/Issue1154PageChangeFocusRepro';
import { Issue1156NestedHorizontalScrollRepro } from './gh-issues/Issue1156NestedHorizontalScrollRepro';
import { Issue1196SetPageAfterAddRepro } from './gh-issues/Issue1196SetPageAfterAddRepro';
import { Issue1199ScrollStateRepro } from './gh-issues/Issue1199ScrollStateRepro';
import { Issue1202BlankPageRepro } from './gh-issues/Issue1202BlankPageRepro';
import { Issue1205DiagonalSwipeRepro } from './gh-issues/Issue1205DiagonalSwipeRepro';
import { Issue1223SlideDuringResizeRepro } from './gh-issues/Issue1223SlideDuringResizeRepro';
import { Issue1229TextInputCursorRepro } from './gh-issues/Issue1229TextInputCursorRepro';
import { Issue1230PagerBetweenPagesRepro } from './gh-issues/Issue1230PagerBetweenPagesRepro';
import { Issue1248ClippedTextScrollRepro } from './gh-issues/Issue1248ClippedTextScrollRepro';
import { Issue1250PageSelectedTimingRepro } from './gh-issues/Issue1250PageSelectedTimingRepro';
import { Issue1272AppearanceChangeRepro } from './gh-issues/Issue1272AppearanceChangeRepro';
import { Issue219EmptyPagerRepro } from './gh-issues/Issue219EmptyPagerRepro';
import { Issue424SwipeCancelsPressRepro } from './gh-issues/Issue424SwipeCancelsPressRepro';
import { Issue965PagesBeforeCurrentRepro } from './gh-issues/Issue965PagesBeforeCurrentRepro';
import {
  PR1194RemountInitialPageCoverScreen,
  PR1194RemountInitialPageRepro,
} from './gh-issues/PR1194RemountInitialPageRepro';
import { PR1241SwitchStateRestoreRepro } from './gh-issues/PR1241SwitchStateRestoreRepro';
import { colors, radius } from './theme';

function BasicPagerViewExampleScreen() {
  return <BasicPagerViewExample isHorizontal={true} />;
}

function VerticalBasicPagerViewExampleScreen() {
  return <BasicPagerViewExample isHorizontal={false} />;
}

type Example = {
  component: React.ComponentType;
  name: string;
  testID?: string;
  options?: NativeStackNavigationOptions;
};

const chevron =
  Platform.OS === 'ios' && I18nManager.getConstants().isRTL ? '‹' : '›';

const sections: { title: string; data: Example[] }[] = [
  {
    title: 'Fundamental Examples',
    data: [
      {
        component: BasicPagerViewExampleScreen,
        name: 'Basic Example',
        testID: 'example-basic-horizontal',
        options: { fullScreenGestureEnabled: false },
      },
      {
        component: VerticalBasicPagerViewExampleScreen,
        name: 'Vertical Basic Example',
        testID: 'example-basic-vertical',
      },

      { component: OnPageScrollExample, name: 'OnPageScroll Example' },
      { component: OnPageSelectedExample, name: 'OnPageSelected Example' },
      {
        component: SetPageAnimationExample,
        name: 'setPage Animation Example',
        testID: 'example-set-page-animation',
      },
      {
        component: NativeDriverEventsExample,
        name: 'Native Driver Events Example',
      },

      {
        component: ScrollablePagerViewExample,
        name: 'Scrollable PagerView Example',
      },
      {
        component: NestedPagerView,
        name: 'Nested PagerView Example',
      },
      {
        component: NestedHorizontalScrollViewExample,
        name: 'NestedHorizontalScrollViewExample',
      },

      {
        component: ScrollViewInsideExample,
        name: 'ScrollView inside PagerView Example',
      },
      { component: LazyPagerViewExample, name: 'Lazy PagerView Example' },
    ],
  },
  {
    title: 'TabView Examples',
    data: [
      { component: MaterialTopBarExample, name: 'MaterialTopBarExample' },
      { component: TabBarIconExample, name: 'TabBarIconExample' },
      { component: CustomTabBarExample, name: 'CustomTabBarExample' },
      { component: CoverflowExample, name: 'CoverflowExample' },
      {
        component: TabViewInsideScrollViewExample,
        name: 'TabView inside ScrollView Example',
      },
    ],
  },
  {
    title: 'Additional Examples',
    data: [
      { component: PagerHookExample, name: 'Pager Hook Example' },
      { component: KeyboardExample, name: 'Keyboard Example' },
      {
        component: KeyboardDismissModeExample,
        name: 'Keyboard Dismiss Mode Example',
        testID: 'example-keyboard-dismiss-mode',
      },
      {
        component: HeadphonesCarouselExample,
        name: 'Headphones Carousel Example',
      },
      { component: PaginationDotsExample, name: 'Pagination Dots Example' },
      {
        component: MemoPagesExample,
        name: 'Memo Pages Example',
        testID: 'example-memo-pages',
      },
      {
        component: ReanimatedOnPageScrollExample,
        name: 'Reanimated onPageScroll example',
      },
      {
        component: YieldToNestedGesturesExample,
        name: 'Yield to Nested Gestures Example',
        testID: 'example-yield-to-nested-gestures',
      },
    ],
  },
  {
    title: 'Github Issues Examples',
    data: [
      {
        component: Issue1083ModalSetPageExample,
        name: 'Issue #1083 Modal SetPage Repro',
      },
      {
        component: Issue1050BackGestureRepro,
        name: 'Issue #1050 Back Gesture Repro',
      },
      {
        component: Issue1050NestedStackBackGestureRepro,
        name: 'Issue #1050 Nested Stack Back Gesture Repro',
      },
      {
        component: Issue1096KeyboardShrinkRepro,
        name: 'Issue #1096 Keyboard Shrink Repro',
      },
      {
        component: Issue1098NestedPagerRepro,
        name: 'Issue #1098 Nested Pager Repro',
      },
      {
        component: Issue1099SafeAreaRepro,
        name: 'Issue #1099 Safe Area Repro',
      },
      {
        component: Issue1142SearchBarInsetRepro,
        name: 'Issue #1142 Search Bar Inset Repro',
      },
      {
        component: Issue1154PageChangeFocusRepro,
        name: 'Issue #1154 Page Change Focus Repro',
      },
      {
        component: Issue1156NestedHorizontalScrollRepro,
        name: 'Issue #1156 Nested Horizontal Scroll Repro',
      },
      {
        component: Issue1196SetPageAfterAddRepro,
        name: 'Issue #1196 Set Page After Add Repro',
      },
      {
        component: Issue1199ScrollStateRepro,
        name: 'Issue #1199 Scroll State Repro',
      },
      {
        component: Issue1202BlankPageRepro,
        name: 'Issue #1202 Blank Page Repro',
      },
      {
        component: Issue1205DiagonalSwipeRepro,
        name: 'Issue #1205 Diagonal Swipe Repro',
      },
      {
        component: Issue1223SlideDuringResizeRepro,
        name: 'Issue #1223 Slide During Resize Repro',
      },
      {
        component: Issue1229TextInputCursorRepro,
        name: 'Issue #1229 TextInput Cursor Repro',
      },
      {
        component: Issue1230PagerBetweenPagesRepro,
        name: 'Issue #1230 Pager Between Pages Repro',
      },
      {
        component: Issue1248ClippedTextScrollRepro,
        name: 'Issue #1248 Clipped Text Scroll Repro',
      },
      {
        component: Issue1250PageSelectedTimingRepro,
        name: 'Issue #1250 Page Selected Timing Repro',
      },
      {
        component: Issue1272AppearanceChangeRepro,
        name: 'Issue #1272 Appearance Change Repro',
      },
      {
        component: Issue219EmptyPagerRepro,
        name: 'Issue #219 Empty Pager Repro',
      },
      {
        component: Issue424SwipeCancelsPressRepro,
        name: 'Issue #424 Swipe Cancels Press Repro',
      },
      {
        component: Issue965PagesBeforeCurrentRepro,
        name: 'Issue #965 Pages Before Current Repro',
      },
      {
        component: PR1194RemountInitialPageRepro,
        name: 'PR #1194 Remount InitialPage Repro',
      },
      {
        component: PR1241SwitchStateRestoreRepro,
        name: 'PR #1241 Switch State Restore Repro',
      },
    ],
  },
];

const allExamples = sections.flatMap((section) => section.data);

const HOME_ROUTE = 'PagerView Example';

// `pagerview://example/<testID>` opens an example the way tapping its row
// does. Naming the home route initialRouteName makes a link that arrives while
// the app runs push the example over the home list instead of resetting the
// stack, and a cold start through a link still has home to go back to.
// `reset` instead replaces the running app's stack with home and a freshly
// mounted example, without an animation, so automation can start each test on
// a new example without relaunching the app. `mount=<id>` names the mount in
// an `example-mount-<id>` testID, which tells automation the previous mount is
// gone.
type ExampleParams = { reset?: boolean; mount?: string } | undefined;

const linking: LinkingOptions<ParamListBase> = {
  prefixes: ['pagerview://'],
  config: { initialRouteName: HOME_ROUTE, screens: {} },
  getStateFromPath(path) {
    const match = /^\/?example\/([^?#]+)(?:\?([^#]*))?/.exec(path);
    const testID = match ? decodeURIComponent(match[1]) : undefined;
    const example = allExamples.find(
      (candidate) => (candidate.testID ?? candidate.name) === testID
    );
    const query = (match?.[2] ?? '').split('&');
    const mount = query
      .find((part) => part.startsWith('mount='))
      ?.slice('mount='.length);
    const params: ExampleParams = {
      reset: query.includes('reset'),
      mount,
    };
    return example
      ? { routes: [{ name: HOME_ROUTE }, { name: example.name, params }] }
      : undefined;
  },
  getActionFromState(state, options) {
    const reset = state.routes.some(
      (route) => (route.params as ExampleParams)?.reset
    );
    if (!reset) return getActionFromState(state, options);
    // The keyboard outlives the input it belongs to; blurring that input
    // while it is still mounted hides it.
    Keyboard.dismiss();
    return CommonActions.reset(state);
  },
};

function ExampleLayout({
  children,
  route,
}: {
  children: React.ReactElement;
  route: { params?: object };
}) {
  const mount = (route.params as ExampleParams)?.mount;
  return (
    <>
      {children}
      {mount !== undefined && (
        <View
          testID={`example-mount-${mount}`}
          collapsable={false}
          style={styles.mountMarker}
        />
      )}
    </>
  );
}

function App() {
  const navigation = useNavigation();
  return (
    <ScrollView
      testID="home-list"
      style={styles.screen}
      contentContainerStyle={styles.content}
      contentInsetAdjustmentBehavior="automatic"
    >
      {sections.map((section) => (
        <View key={section.title} style={styles.section}>
          <Text style={styles.sectionTitle}>{section.title}</Text>
          <View style={styles.card}>
            {section.data.map((example, index) => (
              <Pressable
                key={example.name}
                testID={example.testID ?? example.name}
                style={({ pressed }) => [
                  styles.row,
                  index > 0 && styles.rowDivider,
                  pressed && styles.rowPressed,
                ]}
                onPress={() => {
                  //@ts-ignore
                  navigation.navigate(example.name);
                }}
              >
                <Text style={styles.rowText}>{example.name}</Text>
                <Text style={styles.chevron}>{chevron}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

/**
 * Flips the layout direction. The button reflects the pending direction right
 * away, so automation can wait for the flip before relaunching: the direction
 * itself only applies on the next launch in release builds, and killing the
 * app straight after the press can race I18nManager's async preference write.
 */
function LayoutDirectionToggle() {
  const [isRTL, setIsRTL] = React.useState(I18nManager.getConstants().isRTL);
  return (
    <Pressable
      testID={`layout-direction-${isRTL ? 'rtl' : 'ltr'}`}
      hitSlop={8}
      style={({ pressed }) => [styles.toggle, pressed && styles.togglePressed]}
      onPress={() => {
        const next = !I18nManager.getConstants().isRTL;
        I18nManager.forceRTL(next);
        setIsRTL(next);
        DevSettings.reload();
      }}
    >
      <Text style={styles.toggleText}>{isRTL ? 'RTL' : 'LTR'}</Text>
    </Pressable>
  );
}

const renderLayoutDirectionToggle = () => <LayoutDirectionToggle />;

const navigationTheme: Theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.primary,
    background: colors.background,
    card: colors.background,
    text: colors.foreground,
    border: colors.border,
  },
};

const NavigationStack = createNativeStackNavigator();

export function Navigation() {
  return (
    <SafeAreaProvider style={styles.root}>
      <StatusBar barStyle="dark-content" />
      <NavigationContainer theme={navigationTheme} linking={linking}>
        <NavigationStack.Navigator
          initialRouteName={HOME_ROUTE}
          screenOptions={{
            headerShadowVisible: false,
            headerTintColor: colors.foreground,
            headerTitleStyle: { fontWeight: '600' },
            headerBackButtonDisplayMode: 'minimal',
          }}
        >
          <NavigationStack.Screen
            name={HOME_ROUTE}
            component={App}
            options={{
              title: 'PagerView',
              headerLeft: renderLayoutDirectionToggle,
            }}
          />
          {allExamples.map((example, index) => (
            <NavigationStack.Screen
              key={index}
              name={example.name}
              component={example.component}
              layout={ExampleLayout}
              options={({ route }) => ({
                ...example.options,
                ...((route.params as ExampleParams)?.reset &&
                  ({ animation: 'none' } as const)),
              })}
            />
          ))}
          <NavigationStack.Screen
            name="ModalSetPageModal"
            component={ModalSetPageModalScreen}
            options={{
              presentation: 'modal',
              animation: 'slide_from_bottom',
            }}
          />
          <NavigationStack.Screen
            name="Issue #1142 Plain List"
            component={Issue1142PlainListScreen}
          />
          <NavigationStack.Screen
            name="Issue #1142 Pager List"
            component={Issue1142PagerListScreen}
          />
          <NavigationStack.Screen
            name="PR #1194 Remount InitialPage Cover"
            component={PR1194RemountInitialPageCoverScreen}
          />
        </NavigationStack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  mountMarker: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 1,
    height: 1,
  },
  root: {
    flex: 1,
  },
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 16,
    paddingBottom: 48,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    marginBottom: 8,
    textAlign: 'left',
    paddingHorizontal: 4,
    fontSize: 13,
    fontWeight: '600',
    color: colors.foreground,
  },
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  rowDivider: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  rowPressed: {
    backgroundColor: colors.muted,
  },
  rowText: {
    flex: 1,
    textAlign: 'left',
    fontSize: 15,
    color: colors.foreground,
  },
  chevron: {
    fontSize: 20,
    lineHeight: 20,
    color: colors.mutedForeground,
  },
  toggle: {
    paddingHorizontal: 6,
  },
  togglePressed: {
    opacity: 0.6,
  },
  toggleText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.foreground,
  },
});
