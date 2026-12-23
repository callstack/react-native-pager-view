import { freshAppBeforeEach, expect, test } from './support/test.ts';
import type { App, Device, Screen } from './support/test.ts';
import { openExample } from './support/app.ts';
import type { LayoutDirection } from './support/app.ts';

freshAppBeforeEach();

const options = { tags: ['set-page-animation'] };

async function openSetPageAnimation(
  device: Device,
  app: App,
  screen: Screen,
  direction: LayoutDirection = 'ltr'
): Promise<void> {
  await openExample(
    device,
    app,
    screen,
    'example-set-page-animation',
    direction
  );
  // iOS 18 also reports idle once a right-to-left pager has laid out.
  await expect(screen.getByTestId('set-page-animation-events')).toContainText(
    'selected:0'
  );
}

/** Only Android reports `settling` for a `setPage`, see the docs. */
function slideEvents(platform: string, page: number): string {
  return platform === 'android'
    ? `settling selected:${page} idle`
    : `selected:${page} idle`;
}

for (const direction of ['ltr', 'rtl'] as const) {
  test.describe(direction, () => {
    test(
      `direct setPage selects only the target page (${direction})`,
      options,
      async ({ device, app, screen, platform }) => {
        await openSetPageAnimation(device, app, screen, direction);

        await screen.getByTestId('set-page-animation-direct-last').tap();
        await expect(
          screen.getByTestId('set-page-animation-events')
        ).toHaveText(slideEvents(platform, 7));
        await expect(
          screen.getByTestId('set-page-animation-page-7')
        ).toBeVisible();

        await screen.getByTestId('set-page-animation-direct-first').tap();
        await expect(
          screen.getByTestId('set-page-animation-events')
        ).toHaveText(slideEvents(platform, 0));
        await expect(
          screen.getByTestId('set-page-animation-page-0')
        ).toBeVisible();
      }
    );

    // onPageScroll counts the pages in reading order in both directions.
    test(
      `scroll setPage passes the pages in between, direct setPage does not (${direction})`,
      options,
      async ({ device, app, screen, platform }) => {
        await openSetPageAnimation(device, app, screen, direction);
        const passed = screen.getByTestId('set-page-animation-passed');

        await screen.getByTestId('set-page-animation-scroll-last').tap();
        await expect(
          screen.getByTestId('set-page-animation-events')
        ).toHaveText(slideEvents(platform, 7));
        // From the start, unlike a jump to three pages short of the target
        // (page 4). Pages can pass between two onPageScroll events on a slow
        // emulator, so how many are reported depends on the frame rate; the
        // first one coming before page 4 is the point.
        await expect(passed).toHaveText(/^passed: [1-3](,\d)*,6$/);

        await screen.getByTestId('set-page-animation-direct-first').tap();
        await expect(
          screen.getByTestId('set-page-animation-events')
        ).toHaveText(slideEvents(platform, 0));
        // At most the target's neighbour, which the slide starts from.
        await expect(passed).toHaveText(/passed: (none|1)$/);
      }
    );
  });
}

test(
  'a vertical pager in RTL reports onPageScroll from top to bottom',
  options,
  async ({ device, app, screen, platform }) => {
    await openSetPageAnimation(device, app, screen, 'rtl');
    const events = screen.getByTestId('set-page-animation-events');
    const passed = screen.getByTestId('set-page-animation-passed');

    await screen.getByTestId('set-page-animation-orientation').tap();
    // The vertical pager mounts anew and selects its first page again.
    await expect(events).toHaveText(/selected:0.*selected:0/);

    await screen.getByTestId('set-page-animation-scroll-last').tap();
    await expect(events).toHaveText(slideEvents(platform, 7));

    await screen.getByTestId('set-page-animation-direct-first').tap();
    await expect(events).toHaveText(slideEvents(platform, 0));
    // The slide starts next to page 0. Counted from the bottom, that is page 6.
    await expect(passed).toHaveText(/passed: (none|1)$/);
  }
);

test(
  'the page next to the target is selectable after a direct setPage',
  options,
  async ({ device, app, screen, platform }) => {
    await openSetPageAnimation(device, app, screen);

    await screen.getByTestId('set-page-animation-direct-last').tap();
    // Page 7 is visible while it slides in, and a swipe then cuts the slide short.
    await expect(screen.getByTestId('set-page-animation-events')).toHaveText(
      slideEvents(platform, 7)
    );

    await screen
      .getByTestId('set-page-animation-page-7')
      .swipe({ direction: 'left', momentum: 'fast' });
    await expect(screen.getByTestId('set-page-animation-events')).toContainText(
      'selected:6'
    );
    await expect(screen.getByTestId('set-page-animation-page-6')).toBeVisible();
  }
);
