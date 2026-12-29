# Verifying changes in the example app

The app under test is `example/`, built in Release by CI. Its JavaScript bundle is inside the app, so
it starts without a dev server, and it needs no login, account or network.

## Layout

The app opens on a list titled **PagerView**. Each row opens one example, and the row's text is the
title of the screen it opens. The header's back button returns to the list. The sections, in order:

- **Fundamental Examples**: Basic Example, Vertical Basic Example, OnPageScroll Example,
  OnPageSelected Example, setPage Animation Example, Native Driver Events Example, Scrollable
  PagerView Example, Nested PagerView Example, NestedHorizontalScrollViewExample, ScrollView inside
  PagerView Example, Lazy PagerView Example.
- **TabView Examples**: MaterialTopBarExample, TabBarIconExample, CustomTabBarExample,
  CoverflowExample, TabView inside ScrollView Example.
- **Additional Examples**: Pager Hook Example, Keyboard Example, Keyboard Dismiss Mode Example,
  Headphones Carousel Example, Pagination Dots Example, Memo Pages Example, Reanimated onPageScroll
  example.
- **Github Issues Examples**: one row per regression, named `Issue #<number> … Repro` or
  `PR #<number> … Repro`. A pull request that fixes an issue usually adds or changes its row here.

Only the first rows fit on the screen: scroll the list to reach the rest.

## The shared controls

Most pager examples show the pager on top and a panel with two tabs, **Control** and **Logs**, below.

- Each page reads `page number <n>`, counted from 0, with a Like button and `7 likes`.
- The counter at the bottom reads `01 / 10`: the current page counted from 1, then the page count.
- Start, Prev, Next and Last move the pager. Start and Prev are disabled on the first page, Next and
  Last on the last.
- `Scroll Enabled` and `Overdrag Disabled` are toggles whose text is the current state. `Add new page`
  and `Remove last page` change the page count. `Turn off animations` makes the buttons jump.
- The `state` field reads `idle`, `dragging` or `settling`.
- **Logs** lists the pager's events, newest first: `scroll` with `Position: <n> Offset: <n>`, `select`
  with `Page: <n>`, and `statusChanged`.

## Gestures

- To go to the next page of a horizontal pager, swipe the page to the left. In a vertical pager,
  swipe it up. Swipe across the page itself, not the panel below it.
- A page settles a moment after the swipe. Read the counter once `state` is `idle` again.
- In `Nested PagerView Example` the second page holds a horizontal pager above a vertical one. A swipe
  on an inner pager moves only that pager until it reaches its last page.

## Things that look wrong but are not

- The `LTR` button in the list's header switches the app to right-to-left and the switch survives a
  restart. Leave it alone unless the pull request is about right-to-left layouts, and switch it back
  afterwards.
- `MaterialTopBarExample` starts on a `Pre Auth Screen` with a Login button. It is a stand-in: tapping
  Login shows the tabs, with no account involved.
- `Lazy PagerView Example` counts pages from 1 (`Mounted page 1`, `01 / 20`) and shows how many pages
  are mounted. That count grows as pages are visited and never shrinks.

## Checks

Check what the pull request says it changes on the example that shows it, then nearby behaviour the
same code serves. A change to the native pager (`ios/`, `android/`) or to `src/` reaches every
example: check paging by swipe and by the buttons on Basic Example, and the examples closest to the
change (Vertical Basic Example for orientation, the nested examples for gesture handling, the Keyboard
examples for focus and the keyboard, Lazy PagerView Example for `useLazyPages`, the TabView examples
for tab views). A fix for an issue is checked on that issue's row under Github Issues Examples.
