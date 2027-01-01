import { freshAppBeforeEach, expect, test } from './support/test.ts';
import { openExample } from './support/app.ts';

freshAppBeforeEach();

test('pager inside a ScrollView keeps its page across vertical scrolls', async ({
  device,
  app,
  screen,
}) => {
  await openExample(device, app, screen, 'Scrollable PagerView Example');
  const pager = screen.getByTestId('pager-view');
  await expect(pager).toBeVisible();
  await expect(screen.getByTestId('scroll-view')).toBeVisible();
  await expect(screen.getByTestId('pageNumber0')).toHaveText('page number 0');

  await pager.swipe({ direction: 'right', momentum: 'fast' });
  await expect(screen.getByTestId('pageNumber1')).toHaveText('page number 1');

  await screen.scrollUntilVisible(screen.getByTestId('scrollable-spacer-9'), {
    direction: 'down',
  });
  await expect(screen.getByTestId('pageNumber1')).toBeHidden();

  await screen.scrollUntilVisible(screen.getByTestId('pageNumber1'), {
    direction: 'up',
  });
  await expect(screen.getByTestId('pageNumber1')).toHaveText('page number 1');

  await pager.swipe({ direction: 'right', momentum: 'fast' });
  await expect(screen.getByTestId('pageNumber2')).toHaveText('page number 2');
});

// Android-only: the ScrollView cancels the pager's touch when it takes over a
// scroll, and Compose measured the next slow swipe from where that scroll began.
test(
  'a slow swipe changes the page after a scroll that started on the pager',
  { tags: ['regression'], platforms: ['android'] },
  async ({ device, app, screen }) => {
    await openExample(device, app, screen, 'Scrollable PagerView Example');
    const box = await screen.getByTestId('pager-view').boundingBox();
    if (!box) throw new Error('pager-view has no bounds');
    const at = (x: number, y: number) => ({
      x: box.x + box.width * x,
      y: box.y + box.height * y,
    });
    const label = (page: number) =>
      screen.getByTestId(`pageNumber${page}`).boundingBox();
    const initial = await label(0);
    if (!initial) throw new Error('pageNumber0 has no bounds');

    // From the middle of the page, so that the swipe below ends less than half
    // a page away from it. A short scroll keeps the label on screen.
    await screen.swipe({ from: at(0.5, 0.9), to: at(0.5, 0.8), duration: 400 });
    await expect.poll(async () => (await label(0))?.y).toBeLessThan(initial.y);

    // Before the fix the page followed the finger and then snapped back.
    await screen.swipe({
      from: at(0.85, 0.25),
      to: at(0.15, 0.25),
      duration: 1500,
    });
    await expect.poll(async () => (await label(1))?.x).toBe(initial.x);
  }
);
