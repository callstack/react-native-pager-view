import { freshAppBeforeEach, expect, test } from '../support/test.ts';
import { openExample } from '../support/app.ts';

freshAppBeforeEach();

test(
  'a native stack in a lazy tab opens after a resize and a scroll',
  // The crash is in UIKit view controller containment; Android pages have no
  // page host controllers.
  { tags: ['regression', 'issue-1222'], platforms: ['ios'] },
  async ({ device, app, screen }) => {
    await openExample(
      device,
      app,
      screen,
      'Issue #1222 Native Stack Tab Repro'
    );
    await expect(screen.getByTestId('issue-1222-chat')).toBeVisible();

    await screen.getByTestId('issue-1222-banner').tap();
    await expect(screen.getByText('Hide banner')).toBeVisible();
    await expect(screen.getByText('No internet connection')).toBeVisible();

    // Before the fix, the collection view's idle prefetch after this scroll
    // gives the cell that still holds page 0's first host to another page, and
    // opening the Gallery then crashes the app.
    await screen.getByTestId('issue-1222-chat').swipe({ direction: 'up' });

    await screen.getByTestId('issue-1222-gallery-tab').tap();
    await expect(screen.getByTestId('issue-1222-gallery')).toBeVisible();

    await screen.getByTestId('issue-1222-folder-tab').tap();
    await expect(screen.getByTestId('issue-1222-folder')).toBeVisible();
    await screen.getByTestId('issue-1222-gallery-tab').tap();
    await expect(screen.getByTestId('issue-1222-gallery')).toBeVisible();
    await screen.getByTestId('issue-1222-chat-tab').tap();
    await expect(screen.getByTestId('issue-1222-chat')).toBeVisible();
  }
);
