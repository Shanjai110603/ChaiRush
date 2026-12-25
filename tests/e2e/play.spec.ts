import { expect, test, type Page } from '@playwright/test';
import type { TrainRun } from '../../src/core/train';

declare global {
  interface Window {
    chaiRush?: { run: TrainRun; columnX: (column: number) => number };
  }
}

const canvasX = (page: Page, column: number) =>
  page
    .locator('canvas')
    .evaluate((el: HTMLCanvasElement, c) => (window.chaiRush!.columnX(c) / el.width) * el.clientWidth, column);

const waiting = (page: Page, column: number) =>
  page.waitForFunction((c) => window.chaiRush?.run.stall.windows[c]?.phase === 'waiting', column);

/** Holds a column until its glass is `past` the line. Releases inside the page so the timing is exact. */
async function pour(page: Page, column: number, past: number): Promise<void> {
  await waiting(page, column);
  await page.mouse.move(await canvasX(page, column), page.viewportSize()!.height * 0.85);
  await page.mouse.down();
  await page.evaluate(
    ([c, extra]) =>
      new Promise<void>((resolve) => {
        const window_ = window.chaiRush!.run.stall.windows[c]!;
        const { glass } = window_;
        let highest = 0;
        const check = () => {
          const emptied = glass.level < highest;
          highest = glass.level;
          if (emptied || window_.phase !== 'waiting' || glass.level >= Math.min(1, glass.target + extra)) {
            window.dispatchEvent(new MouseEvent('mouseup', { button: 0, bubbles: true }));
            resolve();
          } else requestAnimationFrame(check);
        };
        check();
      }),
    [column, past] as const,
  );
  await page.mouse.up();
}

/** Skips the practice glass, then stops patience running out while a slow test machine works. */
async function skipTutorial(page: Page): Promise<void> {
  await page.evaluate(() => {
    const { stall } = window.chaiRush!.run;
    stall.tutorial = false;
    for (const w of stall.windows) if (w.phase === 'empty') w.phaseLeft = 0;
  });
  for (const column of [0, 1, 2]) await waiting(page, column);
  await page.evaluate(() => {
    for (const w of window.chaiRush!.run.stall.windows) w.passenger.patienceLeft = 1000;
  });
}

const state = (page: Page) =>
  page.evaluate(() => {
    const { run } = window.chaiRush!;
    const { coins, streak, tutorial } = run.stall;
    return { coins, streak, tutorial, ...run.stats };
  });

let problems: string[] = [];

async function open(page: Page, path: string): Promise<void> {
  await page.goto(path);
  await page.waitForFunction(() => window.chaiRush, undefined, { timeout: 8000 }).catch(() => {
    throw new Error(`The game did not start. ${problems.join(' | ')}`);
  });
  await waiting(page, 1);
}

test.beforeEach(({ page }) => {
  problems = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
});

test.afterEach(() => expect(problems, 'console errors').toEqual([]));

// Players get WebGL. The other tests use Canvas, which is fast enough without a graphics card.
test('starts and pours on WebGL', async ({ page }, info) => {
  await open(page, '/');
  await page.keyboard.down('2');
  await page.waitForFunction(() => window.chaiRush!.run.stall.windows[1]!.glass.level > 0.2);
  await page.screenshot({ path: info.outputPath('webgl.png') });
  await page.keyboard.up('2');
});

test('the tutorial forgives an overflow and ends on a good glass', async ({ page }, info) => {
  await open(page, '/?canvas');
  await page.waitForTimeout(300);
  await page.screenshot({ path: info.outputPath('tutorial.png') });
  await pour(page, 1, 1);
  expect(await state(page)).toMatchObject({ coins: 0, tutorial: true });
  await page.waitForTimeout(300);
  await page.screenshot({ path: info.outputPath('again.png') });
  await pour(page, 1, -0.01);
  await expect.poll(() => state(page)).toMatchObject({ coins: 18, streak: 1, tutorial: false, perfect: 1 });
});

test('a short glass can be topped up to good', async ({ page }, info) => {
  await open(page, '/?canvas');
  await skipTutorial(page);
  await pour(page, 2, -0.3);
  await expect.poll(() => page.evaluate(() => window.chaiRush!.run.stall.windows[2]!.glass.toppedUp)).toBe(true);
  expect(await state(page)).toMatchObject({ coins: 0, good: 0 });
  await page.screenshot({ path: info.outputPath('short.png') });
  await pour(page, 2, -0.01);
  await expect.poll(() => state(page)).toMatchObject({ perfect: 0, good: 1 });
});

test('an overflow spills, and losing focus stops without judging', async ({ page }) => {
  await open(page, '/?canvas');
  await skipTutorial(page);
  await page.keyboard.down('1');
  await page.waitForFunction(() => window.chaiRush!.run.stall.windows[0]!.glass.level > 0.1);
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await page.keyboard.up('1');
  const glass = await page.evaluate(() => window.chaiRush!.run.stall.windows[0]!.glass);
  expect(glass.level).toBeGreaterThan(0.1);
  expect(glass.toppedUp).toBe(false);

  await pour(page, 1, 1);
  await page.waitForFunction(() => window.chaiRush!.run.stall.windows[1]!.phase === 'empty');
  expect(await state(page)).toMatchObject({ coins: 0, good: 0, over: 0 });
});

test('enough Perfects start Rush', async ({ page }, info) => {
  await open(page, '/?canvas');
  await skipTutorial(page);
  await page.evaluate(() => {
    const { stall } = window.chaiRush!.run;
    stall.rushCharge = stall.difficulty.rushPerfects - 1;
  });
  await pour(page, 0, -0.01);
  await page.waitForFunction(() => window.chaiRush!.run.stall.inRush);
  await page.waitForTimeout(250);
  await page.keyboard.down('3');
  await page.waitForFunction(() => window.chaiRush!.run.stall.windows[2]!.glass.level > 0.2);
  await page.screenshot({ path: info.outputPath('rush.png') });
  await expect.poll(() => state(page)).toMatchObject({ perfect: 2 });
  await page.keyboard.up('3');
});

test('a train leaves, shows results, and the next one keeps the coins', async ({ page }, info) => {
  await open(page, '/?canvas');
  await pour(page, 1, -0.01);
  await expect.poll(() => state(page)).toMatchObject({ perfect: 1 });
  const { coins } = await state(page);
  await waiting(page, 0);
  await waiting(page, 2);
  await page.evaluate(() => {
    const { run } = window.chaiRush!;
    run.timeLeft = 4;
    run.stall.windows[0]!.passenger.patienceLeft = 1.5;
    run.stall.windows[2]!.passenger.patienceLeft = 2.5;
  });
  await page.waitForTimeout(300);
  await page.screenshot({ path: info.outputPath('red-signal.png') });
  await page.waitForFunction(() => window.chaiRush!.run.phase === 'gone', undefined, { timeout: 20_000 });
  await page.waitForTimeout(1800);
  await page.screenshot({ path: info.outputPath('results.png') });

  const old = await page.evaluateHandle(() => window.chaiRush!.run);
  await page.keyboard.press('Enter');
  await page.waitForFunction((before) => window.chaiRush!.run !== before, old);
  await page.waitForFunction(() => window.chaiRush!.run.phase === 'stopped');
  expect(coins).toBeGreaterThan(0);
  expect(await state(page)).toMatchObject({ coins: 0, tutorial: false });
  await waiting(page, 0);
  await page.screenshot({ path: info.outputPath('second-train.png') });
});
