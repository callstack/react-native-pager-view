import { freshAppBeforeEach, expect, test } from '../support/test.ts';
import type { App, Device, Screen } from '../support/test.ts';
import { openExample, type LayoutDirection } from '../support/app.ts';

freshAppBeforeEach();

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Longer than the 0.8s the default spring takes to settle. */
const SETTLE_MS = 1000;

const options = {
  tags: ['regression', 'issue-1230'],
  platforms: ['ios'] as const,
};

async function openRepro(
  device: Device,
  app: App,
  screen: Screen,
  direction: LayoutDirection = 'ltr'
): Promise<void> {
  await openExample(
    device,
    app,
    screen,
    'Issue #1230 Pager Between Pages Repro',
    direction
  );
}

/** Checks the events twice, since a second idle can follow the first. */
async function expectEvents(screen: Screen, events: RegExp): Promise<void> {
  const log = screen.getByTestId('issue-1230-events');
  await expect(log).toHaveText(events);
  await wait(SETTLE_MS);
  await expect(log).toHaveText(events);
}

test(
  'a pager scrolled to a focused field still lands on the page asked for',
  options,
  async ({ device, app, screen }) => {
    await openRepro(device, app, screen);

    // A pager left between pages reports no rest, so it never reports arriving
    // at the page asked for and the input on the page being left keeps focus.
    // The events log names the page each rest belongs to, which is the landing
    // itself rather than the selection that asked for it.
    await screen.getByTestId('issue-1230-strand').tap();

    await expect(screen.getByTestId('issue-1230-events')).toHaveText(
      /idle at 2/
    );
    await expect(screen.getByTestId('issue-1230-status')).toHaveText(
      /^Selected: 2 \| Focused: none/
    );
  }
);

// `cut at` is where the pager was when the later command went out, so a slide
// that was already over cannot pass for one cut short.
for (const [name, trigger, events] of [
  [
    'a direct setPage that cuts a slide short reports idle once',
    'issue-1230-direct-back',
    /^Events: selected 2, cut at 1\.\d\d, selected 0, idle at 0$/,
  ],
  [
    'a direct setPage called off during a slide still lands on its page',
    'issue-1230-direct-called-off',
    /^Events: selected 2, cut at [01]\.\d\d, (selected 1, )+idle at 1$/,
  ],
  [
    'a direct setPage redirected during a slide reports idle only on its page',
    'issue-1230-direct-redirected',
    /^Events: selected 2, cut at [01]\.\d\d, (selected \d, )*idle at 2$/,
  ],
  [
    'a direct setPage sent right after a jump still lands on its page',
    'issue-1230-direct-after-jump',
    /^Events: selected 1, cut at 0\.\d\d, selected 0, idle at 0$/,
  ],
  [
    'a direct setPage whose pages are all removed reports idle once',
    'issue-1230-remove-pages',
    // A pager without pages is at 0 once SwiftUI has rebuilt it, which can come first.
    /^Events: selected 2, cut at [01]\.\d\d, selected 1, idle at [01]$/,
  ],
  [
    'a slide redirected as the pager is resized reports idle once',
    'issue-1230-resize',
    /^Events: selected 1, cut at 0\.\d\d, selected 2, idle at 2$/,
  ],
  [
    'a slide redirected as a page is added reports idle once',
    'issue-1230-append',
    /^Events: selected 1, cut at 0\.\d\d, selected 2, idle at 2$/,
  ],
] as const) {
  test(name, options, async ({ device, app, screen }) => {
    await openRepro(device, app, screen);
    await screen.getByTestId(trigger).tap();
    await expectEvents(screen, events);
  });
}

test(
  'a jump while a finger rests on the pager reports idle',
  options,
  async ({ device, app, screen }) => {
    await openRepro(device, app, screen);
    await screen.getByTestId('issue-1230-hold').longPress({ duration: 1000 });
    await expectEvents(
      screen,
      /^Events: selected 1, cut at 0\.\d\d, selected 2, idle at 2$/
    );
  }
);

test(
  'a slide redirected as a page is added reports idle on its page in RTL',
  options,
  async ({ device, app, screen }) => {
    await openRepro(device, app, screen, 'rtl');
    await screen.getByTestId('issue-1230-append').tap();
    // onPageScroll counts from the left, where page 2 of four is the second.
    await expectEvents(
      screen,
      /^Events: selected 1, cut at \d\.\d\d, selected 2, idle at 1$/
    );
  }
);

test(
  'a tap that stops a slide still reports idle',
  options,
  async ({ device, app, screen }) => {
    await openRepro(device, app, screen);
    const pager = (await screen.getByTestId('issue-1230-pager').boundingBox())!;
    // A slide starts every 450 ms and each tap lands 37 ms later in it, so some land early.
    for (let i = 0; i < 12; i++) {
      await screen.getByTestId('issue-1230-slide-until-touched').tap();
      await wait(1000 + i * 37);
      await screen.tapAt({
        x: pager.x + pager.width / 2,
        y: pager.y + pager.height - 40,
      });
      await wait(SETTLE_MS);
      await expect(screen.getByTestId('issue-1230-events')).toHaveText(
        /idle at \d$/
      );
    }
    // A tap between two slides stops nothing and would prove nothing.
    await expect(screen.getByTestId('issue-1230-status')).toHaveText(
      /Stopped: [1-9]/
    );
  }
);

test(
  'a pager hidden during a drag reports idle',
  options,
  async ({ device, app, screen }) => {
    await openRepro(device, app, screen);
    const pager = (await screen.getByTestId('issue-1230-pager').boundingBox())!;
    const y = pager.y + pager.height - 40;
    await screen.getByTestId('issue-1230-hide-on-drag').tap();
    await screen.swipe({
      from: { x: pager.x + pager.width * 0.8, y },
      to: { x: pager.x + pager.width * 0.2, y },
      duration: 1000,
    });
    await expectEvents(screen, /cut at 0\.\d\d, (selected 1, )?idle at [01]$/);
  }
);
