import { expect, test, type Page } from '@playwright/test';
import type { Stall } from '../../src/core/stall';

declare global {
  interface Window {
    chaiRush?: { stall: Stall; columnX(column: number): number };
  }
}

/** Holds a column until its glass is `past` the line, inside the page so the timing is exact. */
async function pour(page: Page, column: number, past: number): Promise<void> {
  await page.waitForFunction((c) => window.chaiRush?.stall.windows[c]?.phase === 'waiting', column);
  const canvas = page.locator('canvas');
  const box = await canvas.boundingBox();
  if (!box) throw new Error('no canvas');
  const x = await canvas.evaluate(
    (el: HTMLCanvasElement, c) => (window.chaiRush!.columnX(c) / el.width) * el.clientWidth,
    column,
  );
  await page.mouse.move(box.x + x, box.y + box.height * 0.8);
  await page.mouse.down();
  await page.evaluate(
    ([c, extra]) =>
      new Promise<void>((resolve) => {
        const { stall } = window.chaiRush!;
        const { glass } = stall.windows[c]!;
        const check = () => {
          if (glass.level >= Math.min(1, glass.target + extra)) {
            // The same event a real mouse sends, without the trip back to the test.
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

const state = (page: Page) =>
  page.evaluate(() => ({ coins: window.chaiRush!.stall.coins, streak: window.chaiRush!.stall.streak }));

let problems: string[] = [];

test.beforeEach(async ({ page }) => {
  problems = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  await page.goto('/');
  await page.waitForFunction(() => window.chaiRush?.stall.windows[0]?.phase === 'waiting');
});

test.afterEach(() => expect(problems, 'console errors').toEqual([]));

test('a pour on the line is perfect', async ({ page }, info) => {
  await page.screenshot({ path: info.outputPath('start.png') });
  await pour(page, 0, -0.01);
  await expect.poll(() => state(page)).toEqual({ coins: 18, streak: 1 });
  await page.screenshot({ path: info.outputPath('perfect.png') });
});

test('a short glass can be topped up to good', async ({ page }, info) => {
  await pour(page, 2, -0.3);
  await page.waitForTimeout(100);
  expect(await state(page)).toEqual({ coins: 0, streak: 0 });
  await page.screenshot({ path: info.outputPath('short.png') });
  await pour(page, 2, -0.01);
  await expect.poll(() => state(page)).toEqual({ coins: 13, streak: 0 });
});

test('an overflow spills and pays nothing', async ({ page }, info) => {
  await pour(page, 1, 1);
  await page.waitForFunction(() => window.chaiRush!.stall.windows[1]!.phase === 'empty');
  await page.screenshot({ path: info.outputPath('spill.png') });
  expect(await state(page)).toEqual({ coins: 0, streak: 0 });
});

test('number keys pour, and losing focus stops without judging', async ({ page }, info) => {
  await page.keyboard.down('1');
  await page.waitForFunction(() => window.chaiRush!.stall.windows[0]!.glass.level > 0.1);
  await page.screenshot({ path: info.outputPath('pouring.png') });
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await page.keyboard.up('1');
  const glass = await page.evaluate(() => window.chaiRush!.stall.windows[0]!.glass);
  expect(glass.level).toBeGreaterThan(0.1);
  expect(glass.toppedUp).toBe(false);
});
