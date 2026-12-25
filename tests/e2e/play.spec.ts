import { expect, test, type Page } from '@playwright/test';
import type Phaser from 'phaser';
import type { Progress } from '../../src/core/progress';
import { SAVE_VERSION } from '../../src/core/save';
import type { TrainRun } from '../../src/core/train';

declare global {
  interface Window {
    chaiRush?: { run: TrainRun; columnX: (column: number) => number };
    chaiRushGame?: Phaser.Game;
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

const onScreen = (page: Page, scene: string) =>
  page.waitForFunction((key) => window.chaiRushGame?.scene.isActive(key), scene, { timeout: 15_000 });

/** Opens the title screen, with a save if given. */
async function openTitle(page: Page, path: string, save?: Partial<Progress>): Promise<void> {
  if (save) {
    await page.addInitScript(
      (text) => {
        if (!localStorage.getItem('chai-rush')) localStorage.setItem('chai-rush', text);
      },
      JSON.stringify({ version: SAVE_VERSION, ...save }),
    );
  }
  await page.goto(path);
  await onScreen(page, 'Title').catch(() => {
    throw new Error(`The game did not start. ${problems.join(' | ')}`);
  });
  // Screens ignore keys for a moment, so a press meant for the last one does not skip this one.
  await page.waitForTimeout(700);
}

async function open(page: Page, path: string, save?: Partial<Progress>): Promise<void> {
  await openTitle(page, path, save);
  // Slow machines may not be listening yet, so press until it takes.
  await expect(async () => {
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => window.chaiRushGame!.scene.isActive('Play'), undefined, { timeout: 1000 });
  }).toPass({ timeout: 15_000 });
  await waiting(page, 1);
}

/** Taps a point given in game units from the middle of the screen. */
async function tap(page: Page, x: number, y: number): Promise<void> {
  const at = await page.locator('canvas').evaluate(
    (el: HTMLCanvasElement, [dx, dy]) => ({
      x: ((el.width / 2 + dx) / el.width) * el.clientWidth,
      y: ((el.height / 2 + dy) / el.height) * el.clientHeight,
    }),
    [x, y] as const,
  );
  await page.mouse.click(at.x, at.y);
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
    stall.rushCharge = stall.rules.rushPerfects - 1;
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

/** Ends the train that is at the platform, and waits for the results. */
async function finishTrain(page: Page): Promise<void> {
  await page.evaluate(() => (window.chaiRush!.run.timeLeft = 0.5));
  await onScreen(page, 'Results');
  await page.waitForTimeout(1700);
}

const saved = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('chai-rush') ?? '{}') as Progress);

test('finish a train, buy an upgrade, reload, and progress is kept', async ({ page }, info) => {
  await open(page, '/?canvas', { train: 2, coins: 400, tutorialDone: true });
  await pour(page, 1, -0.01);
  await expect.poll(() => state(page)).toMatchObject({ perfect: 1 });
  const { coins } = await state(page);
  await finishTrain(page);
  await page.screenshot({ path: info.outputPath('results.png') });
  expect(await saved(page)).toMatchObject({ train: 3, coins: 400 + coins });

  await tap(page, 0, 288);
  await onScreen(page, 'Shop');
  await page.waitForTimeout(300);
  await page.screenshot({ path: info.outputPath('shop.png') });
  const height = await page.locator('canvas').evaluate((el: HTMLCanvasElement) => el.height);
  // The first row of the list, which hangs from the bottom of the screen.
  await tap(page, 233, height / 2 - 605);
  await expect.poll(async () => (await saved(page)).upgrades.spout).toBe(1);
  await page.screenshot({ path: info.outputPath('bought.png') });
  const before = await saved(page);
  expect(before.coins).toBeLessThan(400);

  await page.reload();
  await onScreen(page, 'Title');
  expect(await saved(page)).toEqual(before);
  await page.waitForTimeout(700);
  await page.keyboard.press('Enter');
  await waiting(page, 1);
  expect(await page.evaluate(() => window.chaiRush!.run.stall.rules.train)).toBe(3);
});

test('the Traveller gives back a page, and the last one ends the story', async ({ page }, info) => {
  await open(page, '/?canvas', { train: 41, pages: 11, tutorialDone: true, language: 'en' });
  await page.evaluate(() => {
    const window_ = window.chaiRush!.run.stall.windows[1]!;
    Object.assign(window_.passenger, { type: 'traveller', patienceLeft: 1000 });
  });
  await pour(page, 1, -0.01);
  await expect.poll(() => page.evaluate(() => window.chaiRush!.run.pageFound)).toBe(true);
  await finishTrain(page);
  await page.keyboard.press('Enter');
  await onScreen(page, 'Book');
  await page.waitForTimeout(900);
  await page.screenshot({ path: info.outputPath('page.png') });
  expect(await saved(page)).toMatchObject({ pages: 12, endingSeen: false });
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await saved(page)).endingSeen).toBe(true);
  await page.waitForTimeout(1000);
  await page.screenshot({ path: info.outputPath('ending.png') });
  await page.keyboard.press('Enter');
  await onScreen(page, 'Play');
});

test('the monkey can be shooed for coins', async ({ page }, info) => {
  await open(page, '/?canvas', { train: 3, pages: 1, tutorialDone: true });
  await page.evaluate(() => {
    const { stall } = window.chaiRush!.run;
    Object.assign(stall, { random: () => 0 });
    stall.windows[1]!.passenger.patienceLeft = 0.01;
  });
  await page.waitForFunction(() => window.chaiRush!.run.stall.windows[1]!.phase === 'monkey');
  await page.waitForTimeout(300);
  await page.screenshot({ path: info.outputPath('monkey.png') });
  await page.keyboard.press('2');
  await expect.poll(() => state(page)).toMatchObject({ coins: 15 });
});

test('changes language and gives the daily gift once', async ({ page }, info) => {
  await openTitle(page, '/?canvas', { train: 8, coins: 10, pages: 2, tutorialDone: true, language: 'en' });
  const { width, height } = await page
    .locator('canvas')
    .evaluate((el: HTMLCanvasElement) => ({ width: el.width, height: el.height }));
  await tap(page, 116 - width / 2, 56 - height / 2);
  await expect.poll(async () => (await saved(page)).language).toBe('ta');
  await page.waitForTimeout(400);
  const ground = Math.min(height * 0.62, height - 380);
  await tap(page, 140, ground + 311 - height / 2);
  await expect.poll(async () => (await saved(page)).coins).toBe(110);
  await page.waitForTimeout(200);
  await page.screenshot({ path: info.outputPath('gift.png') });
  await page.waitForTimeout(2200);
  await tap(page, 140, ground + 311 - height / 2);
  await page.waitForTimeout(300);
  expect((await saved(page)).coins).toBe(110);
});
