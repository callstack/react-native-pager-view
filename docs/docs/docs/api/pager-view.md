# PagerView

```tsx
import PagerView from 'react-native-pager-view';
```

`PagerView` is the default export. It accepts all standard [`View` props](https://reactnative.dev/docs/view#props) plus the props below. Every direct child becomes one page.

## Props

### `initialPage`

| Type     | Default | Platform     |
| -------- | ------- | ------------ |
| `number` | `0`     | Android, iOS |

Index of the page that is selected on mount.

### `scrollEnabled`

| Type      | Default | Platform     |
| --------- | ------- | ------------ |
| `boolean` | `true`  | Android, iOS |

Whether the user can swipe between pages.

### `orientation`

| Type                         | Default        | Platform     |
| ---------------------------- | -------------- | ------------ |
| `'horizontal' \| 'vertical'` | `'horizontal'` | Android, iOS |

Scroll direction.

:::warning
Changing `orientation` after mount is not supported.
:::

### `layoutDirection`

| Type                         | Default    | Platform     |
| ---------------------------- | ---------- | ------------ |
| `'ltr' \| 'rtl' \| 'locale'` | `'locale'` | Android, iOS |

Layout direction. Use `ltr` or `rtl` to set it explicitly, or `locale` to follow [`I18nManager.isRTL`](https://reactnative.dev/docs/i18nmanager).

### `pageMargin`

| Type     | Default | Platform     |
| -------- | ------- | ------------ |
| `number` | `0`     | Android, iOS |

Blank space between pages.

### `keyboardDismissMode`

| Type                  | Default  | Platform     |
| --------------------- | -------- | ------------ |
| `'none' \| 'on-drag'` | `'none'` | Android, iOS |

Whether the keyboard is dismissed when the user drags the pager.

### `lazy`

| Type      | Default | Platform     |
| --------- | ------- | ------------ |
| `boolean` | `false` | Android, iOS |

Mounts a page's content only when the pager gets within [`lazyPreloadDistance`](#lazypreloaddistance) pages of it. After that the page stays mounted, so it keeps its scroll position and state. Pages are tracked by `key`, so adding or removing pages doesn't remount the others.

```tsx
<PagerView
  style={{ flex: 1 }}
  lazy
  renderLazyPlaceholder={() => (
    <View style={{ flex: 1, justifyContent: 'center' }}>
      <ActivityIndicator />
    </View>
  )}
>
  {items.map((item) => (
    <View key={item.id}>
      <Item item={item} />
    </View>
  ))}
</PagerView>
```

Set `lazy` when the pager mounts and leave it. The pager doesn't track the current page while `lazy` is off, so turning it on later mounts the pages around `initialPage` and shows placeholders elsewhere, including the page on screen, until the next swipe or `setPage`.

:::note
With `lazy`, [`onPageScroll`](#onpagescroll) events always reach JS, since that's how the pager tracks which pages to mount. This includes an `Animated.event` with `useNativeDriver`.
:::

[`offscreenPageLimit`](#offscreenpagelimit) is unrelated. It only limits how many pages the Android pager composes, and React still renders every page.

### `lazyPreloadDistance`

| Type     | Default | Platform     |
| -------- | ------- | ------------ |
| `number` | `1`     | Android, iOS |

With [`lazy`](#lazy), how many pages on each side of the current page are mounted ahead of time.

### `renderLazyPlaceholder`

| Type                           | Default | Platform     |
| ------------------------------ | ------- | ------------ |
| `(index: number) => ReactNode` | —       | Android, iOS |

With [`lazy`](#lazy), what a page shows before its content is mounted. With the default distance you'll rarely see it: only when an animated `setPage` passes pages that aren't mounted yet, at the start of a swipe with `lazyPreloadDistance={0}`, or when the JS thread is busy. It isn't a loading state for the page's data.

### `overdrag`

| Type      | Default | Platform |
| --------- | ------- | -------- |
| `boolean` | `false` | iOS      |

Allows bouncing past the first and last page.

### `offscreenPageLimit`

| Type     | Default | Platform |
| -------- | ------- | -------- |
| `number` | `1`     | Android  |

Number of pages kept composed on each side of the visible page.

### `overScrollMode`

| Type                            | Default  | Platform |
| ------------------------------- | -------- | -------- |
| `'auto' \| 'always' \| 'never'` | `'auto'` | Android  |

Overscroll effect at the edges. `never` disables the effect.

## Events

### `onPageScroll`

```ts
(event: PagerViewOnPageScrollEvent) => void
```

Called while moving between pages, either from a swipe or from an animated [`setPage`](#setpage). `event.nativeEvent` contains:

| Field      | Type     | Description                                                                                |
| ---------- | -------- | ------------------------------------------------------------------------------------------ |
| `position` | `number` | Index of the first currently visible page. While swiping from page 1 to page 2, it is `1`. |
| `offset`   | `number` | Progress from `position` to the next page, in the range `[0, 1)`.                          |

:::note Overdrag on iOS
On iOS with [`overdrag`](#overdrag), a bounce past the first page gives a negative `offset`, and a bounce past the last page gives a positive `offset` with `position` still on the last page.
:::

### `onPageSelected`

```ts
(event: PagerViewOnPageSelectedEvent) => void
```

Called when a new page becomes selected, and once on mount for `initialPage`. `event.nativeEvent.position` is the selected index.

### `onPageScrollStateChanged`

```ts
(event: PageScrollStateChangedNativeEvent) => void
```

Called when the scroll state changes. `event.nativeEvent.pageScrollState` is one of:

| Value        | Meaning                                                                                                                       |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| `'idle'`     | The pager is at rest.                                                                                                         |
| `'dragging'` | The user is dragging the pager.                                                                                               |
| `'settling'` | The user released the pager and it is animating to its final page. On Android, an animated `setPage` also reports `settling`. |

## Methods

Call these on a ref typed with [`PagerViewRef`](/docs/api/types#pagerviewref):

```tsx
import { type PagerViewRef } from 'react-native-pager-view';

const ref = useRef<PagerViewRef>(null);

ref.current?.setPage(2);
```

### `setPage`

```ts
setPage(index: number, options?: { animation?: 'scroll' | 'direct' }): void
```

Scrolls to the given page with an animation. An invalid index is ignored.

`animation` picks how a page more than one away is reached:

| Value      | Meaning                                                                                                                                                                                                                                 |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `'scroll'` | Scrolls past every page in between. The default.                                                                                                                                                                                        |
| `'direct'` | Slides the target in next to the current page, as if they were neighbours. `onPageSelected` reports only the target, while `onPageScroll` jumps to the page next to the target before the slide. On iOS 15 it falls back to `'scroll'`. |

```tsx
ref.current?.setPage(5, { animation: 'direct' });
```

On iOS 16 and later the pager does not scroll itself to reveal a focused text input. UIKit reveals a first responder by scrolling the nearest scrolling ancestor, which for a pager is the view that pages, so an input focused on a page that is not shown would leave the pager between pages rather than change the page. Change the page with `setPage` and focus the input once the pager has come to rest there: `onPageScrollStateChanged` carries no page, so keep the position from the last `onPageScroll` that reported an `offset` of 0, which the pager sends just before it reports `idle`, and focus only when that position is the page you asked for. On iOS that position counts the pages from the left, while `setPage` and `onPageSelected` count them in reading order, so a right-to-left layout has to mirror one of them before comparing. On iOS `onPageSelected` arrives as the slide starts, where the page can still be out of the window and focus does nothing, and an `idle` can name another page when the user stops the pager there or, on iOS 15, when a slide is cut short. A field inside a page is still revealed by the scroll views within that page.

### `setPageWithoutAnimation`

```ts
setPageWithoutAnimation(index: number): void
```

Jumps to the given page without an animation. An invalid index is ignored.

### `setScrollEnabled`

```ts
setScrollEnabled(scrollEnabled: boolean): void
```

Enables or disables swiping imperatively. Prefer the [`scrollEnabled`](#scrollenabled) prop; use this when a re-render would get in the way, for example during an animation.
