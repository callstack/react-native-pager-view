import { freshAppBeforeEach, expect, test } from '../support/test.ts';
import type { App, Device, Screen } from '../support/test.ts';
import { openExample } from '../support/app.ts';

freshAppBeforeEach();

const options = {
  tags: ['regression', 'issue-1223'],
  platforms: ['ios'] as const,
};

async function openRepro(
  device: Device,
  app: App,
  screen: Screen
): Promise<void> {
  await openExample(
    device,
    app,
    screen,
    'Issue #1223 Slide During Resize Repro'
  );
  await expect(screen.getByTestId('issue-1223-status')).toHaveText('Ready');
}

/**
 * Checks that the pager slid to `page` and stopped there, selecting no other
 * page on the way, and was resized at least `resizes` times. A slide reports
 * around eighteen moves and a jump none, so the floor is low enough for a loaded
 * machine that drops frames.
 */
async function expectSlidWhileResized(
  screen: Screen,
  page: number,
  resizes: number
): Promise<void> {
  await expect(screen.getByTestId('issue-1223-status')).toHaveText(
    new RegExp(
      `^Selected: ${page} \\| At: ${page} \\| Moves: ([5-9]|\\d\\d) \\| Resizes: ([${resizes}-9]|\\d\\d)`
    )
  );
}

for (const [name, button, page, resizes] of [
  ['a resize sent with setPage', 'issue-1223-together', 1, 1],
  ['two resizes during the slide', 'issue-1223-during', 1, 2],
  ['a resize on every move', 'issue-1223-always', 1, 2],
  ['two resizes during a direct slide', 'issue-1223-direct', 3, 2],
] as const) {
  test(
    `setPage slides through ${name}`,
    options,
    async ({ device, app, screen }) => {
      await openRepro(device, app, screen);
      await screen.getByTestId(button).tap();
      await expectSlidWhileResized(screen, page, resizes);
    }
  );
}

test(
  'setPage slides while the keyboard it closes resizes the pager',
  options,
  async ({ device, app, screen }) => {
    await openRepro(device, app, screen);
    // Twice over: the first page change after a launch slid even while the
    // later ones jumped.
    for (const page of [1, 2]) {
      await screen.getByTestId(`issue-1223-input-${page - 1}`).tap();
      await expect(screen.getByTestId('issue-1223-keyboard')).toHaveText(
        'Keyboard: open'
      );
      await screen.getByTestId('issue-1223-next').tap();
      await expectSlidWhileResized(screen, page, 1);
    }
  }
);

// TabView ignores a jump to the page a slide is nearest to, which it is past
// halfway.
for (const [when, button] of [
  ['as it starts', 'issue-1223-jump'],
  ['past halfway', 'issue-1223-jump-late'],
] as const) {
  test(
    `setPageWithoutAnimation ends a slide to the same page ${when}`,
    options,
    async ({ device, app, screen }) => {
      await openRepro(device, app, screen);
      await screen.getByTestId(button).tap();
      // Moves reported after the jump was sent. It takes a few to arrive, where
      // the rest of the slide reports at least eight.
      await expect(screen.getByTestId('issue-1223-status')).toHaveText(
        /^Selected: 1 \| At: 1 \| Moves: [0-5] \|/
      );
    }
  );
}

test(
  'a slide that leaves the screen rests on its page',
  options,
  async ({ device, app, screen }) => {
    await openRepro(device, app, screen);
    await screen.getByTestId('issue-1223-leave').tap();
    await expect(screen.getByTestId('issue-1250-status')).toBeVisible();
    await screen.getByTestId('BackButton').tap();
    await expect(screen.getByTestId('issue-1223-status')).toHaveText(
      /^Selected: 1 \| At: 1 \|/
    );
  }
);

test(
  'setPageWithoutAnimation sent with a setPage to the same page jumps',
  options,
  async ({ device, app, screen }) => {
    await openRepro(device, app, screen);
    await screen.getByTestId('issue-1223-jump-at-once').tap();
    await expect(screen.getByTestId('issue-1223-status')).toHaveText(
      /^Selected: 1 \| At: \d \| Moves: \d \|/
    );
    await expect(screen.getByTestId('issue-1223-page-1')).toBeVisible();
  }
);

test(
  'a layout direction that changes during a slide still lands on its page',
  options,
  async ({ device, app, screen }) => {
    await openRepro(device, app, screen);
    await screen.getByTestId('issue-1223-mirror').tap();
    // onPageScroll counts from the left, where page 1 of four is now the third.
    await expect(screen.getByTestId('issue-1223-status')).toHaveText(
      /^Selected: 1 \| At: 2 \|/
    );
  }
);

test(
  'a page replaced during a slide still lands on its page',
  options,
  async ({ device, app, screen }) => {
    await openRepro(device, app, screen);
    await screen.getByTestId('issue-1223-replace').tap();
    await expect(screen.getByTestId('issue-1223-status')).toHaveText(
      /^Selected: 1 \| At: 1 \|/
    );
  }
);
