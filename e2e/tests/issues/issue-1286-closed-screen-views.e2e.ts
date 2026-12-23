import { execFile } from 'node:child_process';
import { freshAppBeforeEach, expect, test } from '../support/test.ts';
import type { Device } from '../support/test.ts';
import { APP_ID } from '../../targets.ts';
import { waitForHome } from '../support/app.ts';

freshAppBeforeEach();

// Android-only: the leak is in Compose's interop focus node, which iOS has no
// counterpart for.
const options = {
  tags: ['regression', 'issue-1286'],
  platforms: ['android'],
  // The leaking path never settles, so both count reads spend their whole
  // budget on top of the cycles.
  timeout: 300_000,
};

const EXAMPLE = 'example-basic-horizontal';
const CYCLES = 20;
// A leaked page costs about 65 views, so 20 cycles leave roughly 1300 behind.
// The ceiling leaves room for views the runtime has not collected yet and not
// for a single leaked page.
const VIEW_CEILING = 300;
// The pop has to still be running when React drops the pager, which is what
// leaves the focus listener on the window. Driving through adb keeps that
// ordering: the engine waits for the UI to settle between actions, and a
// settled pop detaches the page before the node does.
const SETTLE_MS = 2000;
const SETTLE_ATTEMPTS = 6;
const SETTLE_INTERVAL_MS = 4000;

// The only way to name the device this test drives, since adb has no other
// handle on which emulator the engine picked.
function adb(device: Device, ...args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile(
      'adb',
      ['-s', device.unstable_raw.deviceId, ...args],
      (error, stdout) => (error ? reject(error) : resolve(stdout))
    );
  });
}

async function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function viewCount(device: Device): Promise<number> {
  const out = await adb(device, 'shell', 'dumpsys', 'meminfo', APP_ID);
  const match = /Views:\s+(\d+)/.exec(out);
  if (!match) throw new Error('dumpsys meminfo reported no view count');
  return Number(match[1]);
}

/**
 * Reads the count until two readings a few seconds apart agree: views of a
 * screen that only finished animating out take a moment to be collected, and
 * the leak never comes back down. Gives up after a fixed number of reads so a
 * build that leaks reports the difference instead of running out of time.
 */
async function settledViewCount(device: Device): Promise<number> {
  let previous = Number.NaN;
  for (let attempt = 0; attempt < SETTLE_ATTEMPTS; attempt++) {
    await sleep(SETTLE_INTERVAL_MS);
    const current = await viewCount(device);
    if (current === previous) return current;
    previous = current;
  }
  return previous;
}

test(
  'closing a screen with a pager leaves no views behind',
  options,
  async ({ device, screen }) => {
    await device.openApp(APP_ID, { relaunch: true });
    await waitForHome(screen);
    const before = await settledViewCount(device);

    for (let cycle = 1; cycle <= CYCLES; cycle++) {
      await adb(
        device,
        'shell',
        'am',
        'start',
        '-a',
        'android.intent.action.VIEW',
        '-d',
        `pagerview://example/${EXAMPLE}?mount=${cycle}`,
        APP_ID
      );
      // A link that resolves to nothing, or a back key the device drops, would
      // leave the count flat and report a leak-free build as clean.
      await screen
        .getByTestId(`example-mount-${cycle}`)
        .waitFor({ state: 'visible', timeout: 10_000 });
      await sleep(SETTLE_MS);
      await adb(device, 'shell', 'input', 'keyevent', 'KEYCODE_BACK');
      await sleep(SETTLE_MS);
    }

    const after = await settledViewCount(device);
    expect(after - before).toBeLessThanOrEqual(VIEW_CEILING);
  }
);
