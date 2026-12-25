import { expect, test, type Page } from '@playwright/test';
import type Phaser from 'phaser';
import { newProgress, type Glass, type Progress } from '../../src/core/progress';
import type { Ride } from '../../src/core/ride';
import { SAVE_VERSION } from '../../src/core/save';

declare global {
  interface Window {
    chaiRush?: { ride: Ride };
    chaiRushGame?: Phaser.Game;
  }
}

let problems: string[] = [];
const onScreen = (page: Page, scene: string, timeout = 20_000) =>
  page.waitForFunction((key) => window.chaiRushGame?.scene.isActive(key), scene, { timeout });
const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('chai-rush') ?? '{}') as Progress);

/** Opens the title screen, with a save if given. */
async function open(page: Page, path: string, save?: Partial<Progress>): Promise<void> {
  if (save) {
    await page.addInitScript(
      (text) => {
        if (!localStorage.getItem('chai-rush')) localStorage.setItem('chai-rush', text);
      },
      JSON.stringify({ version: SAVE_VERSION, ...newProgress(), taught: true, taughtEvening: true, language: 'en', ...save }),
    );
  }
  await page.goto(path);
  await onScreen(page, 'Title').catch(() => {
    throw new Error(`The game did not start. ${problems.join(' | ')}`);
  });
}

/** Presses Enter until another screen opens. Screens ignore keys for a moment, so one press may not do. */
async function confirm(page: Page, next: string): Promise<void> {
  await expect(async () => {
    await page.keyboard.press('Enter');
    await onScreen(page, next, 1000);
  }).toPass({ timeout: 20_000 });
}

/** Plays with the space bar, inside the page so the timing is exact, until `done` people have been met or the train is gone. */
async function play(page: Page, done = 99, stopAt = 0): Promise<void> {
  await onScreen(page, 'Ride');
  await page.evaluate(
    ([count, level]) =>
      new Promise<void>((resolve) => {
        const { ride } = window.chaiRush!;
        const key = (type: string) => window.dispatchEvent(new KeyboardEvent(type, { keyCode: 32, key: ' ', bubbles: true }));
        let held = false;
        let met = 0;
        let caught: number | null = null;
        const stop = (letGo: boolean) => {
          clearInterval(timer);
          if (letGo && held) key('keyup');
          resolve();
        };
        const timer = setInterval(() => {
          if (ride.caught !== caught) {
            if (caught !== null) met += 1;
            caught = ride.caught;
          }
          if (ride.phase === 'ended' || met >= count) {
            stop(true);
            return;
          }
          if (held) {
            if (ride.phase === 'pouring' && level > 0 && ride.level >= level) stop(false);
            else if (ride.phase === 'pouring' && ride.level >= ride.line - 0.01) {
              key('keyup');
              held = false;
            } else if (ride.phase === 'rolling' || ride.phase === 'still') {
              key('keyup');
              held = false;
            }
            return;
          }
          const next = ride.riders.find(
            (r, i) => !ride.done.has(i) && r.role !== 'sleeper' && r.role !== 'monkey' && (ride.mode === 'morning' || r.returning),
          );
          const isHere = next && ride.position + ride.speed * 0.1 >= next.x - 8;
          if (ride.phase === 'lingering' || ride.phase === 'still' || (ride.phase === 'rolling' && isHere)) {
            key('keydown');
            held = true;
          }
        }, 8);
      }),
    [done, stopAt] as const,
  );
}

const glasses = (...kinds: Glass['kind'][]): Glass[] => kinds.map((kind, id) => ({ id: id + 20, kind, trips: 1 }));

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
  await confirm(page, 'Ride');
  await play(page, 1, 0.3);
  await page.screenshot({ path: info.outputPath('webgl.png') });
  await page.keyboard.up('Space');
});

test('a whole first day: glasses go out, come home, and are kept after a reload', async ({ page }, info) => {
  await open(page, '/?canvas');
  await page.screenshot({ path: info.outputPath('title.png') });
  await confirm(page, 'Ride');
  await play(page);
  await expect.poll(async () => (await saved(page)).time, { timeout: 15_000 }).toBe('evening');
  expect((await saved(page)).away).toHaveLength(5);
  await page.waitForFunction(() => window.chaiRush?.ride.mode === 'evening');
  await play(page);
  await onScreen(page, 'Home');
  await page.waitForTimeout(2200);
  await page.screenshot({ path: info.outputPath('home.png') });
  const before = await saved(page);
  expect(before).toMatchObject({ day: 2, time: 'morning', homecomings: 5 });
  expect(before.shelf).toHaveLength(6);

  await page.reload();
  await onScreen(page, 'Title');
  expect(await saved(page)).toEqual(before);
});

test('losing focus stops the pour without judging it', async ({ page }) => {
  await open(page, '/?canvas');
  await confirm(page, 'Ride');
  await play(page, 1, 0.3);
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await page.waitForTimeout(1500);
  const ride = await page.evaluate(() => ({ phase: window.chaiRush!.ride.phase, sent: window.chaiRush!.ride.sent }));
  expect(ride).toEqual({ phase: 'lingering', sent: 0 });
});

test('glasses can be swapped on the shelf before the train', async ({ page }, info) => {
  const shelf = glasses('cracked', 'two', 'cutting', 'curved', 'mug', 'bowl', 'clay', 'plain');
  await open(page, '/?canvas', { day: 12, shelf });
  await confirm(page, 'Shelf');
  await page.waitForTimeout(400);
  await page.screenshot({ path: info.outputPath('shelf.png') });
  const hook = async (column: number) => {
    const at = await page.locator('canvas').evaluate((el: HTMLCanvasElement, c) => {
      const spare = Math.max(0, el.height - 1000);
      const x = el.width / 2 + (c - 1.5) * 164;
      const y = 570 + spare * 0.42 - 150;
      return { x: (x / el.width) * el.clientWidth, y: (y / el.height) * el.clientHeight };
    }, column);
    await page.mouse.click(at.x, at.y);
    await page.waitForTimeout(150);
  };
  await hook(0);
  await hook(3);
  await expect.poll(async () => (await saved(page)).shelf.map(({ kind }) => kind).slice(0, 4)).toEqual(['curved', 'two', 'cutting', 'cracked']);
  await confirm(page, 'Ride');
  await play(page, 3, 0.5);
  await page.screenshot({ path: info.outputPath('morning.png') });
  expect(await page.evaluate(() => window.chaiRush!.ride.queue[0])).toBe('curved');
  await page.keyboard.up('Space');
});

test("today's train keeps the first result, and leaves the story alone", async ({ page }, info) => {
  await open(page, '/?canvas', { day: 6 });
  await page.evaluate(() => window.chaiRushGame!.scene.getScene('Title').scene.start('Ride', { daily: true }));
  await play(page);
  await onScreen(page, 'Daily');
  await page.waitForTimeout(300);
  await page.screenshot({ path: info.outputPath('daily.png') });
  const progress = await saved(page);
  expect(progress).toMatchObject({ day: 6, time: 'morning', away: [] });
  expect(progress.daily?.result.length).toBeGreaterThan(4);
});

test('on the last evening the blue glass comes home, and the train stays', async ({ page }, info) => {
  const [glass] = glasses('plain');
  await open(page, '/?canvas', {
    day: 30,
    notes: 7,
    time: 'evening',
    away: [{ glass: glass!, look: 'flowers', back: 30, trinket: null }],
  });
  await confirm(page, 'Ride');
  await play(page);
  const position = () => page.evaluate(() => window.chaiRush!.ride.position);
  const stopped = await position();
  await page.waitForTimeout(6200);
  expect(await position()).toBe(stopped);
  await page.screenshot({ path: info.outputPath('stopped.png') });
  await onScreen(page, 'Card');
  await page.waitForTimeout(900);
  await page.screenshot({ path: info.outputPath('ending.png') });
  expect((await saved(page)).ended).toBe(true);
  await confirm(page, 'Title');
});

test('shows every language and the album', async ({ page }, info) => {
  await open(page, '/?canvas', { day: 9, notes: 2, moments: ['student1'], trinkets: ['flower'] });
  await page.waitForTimeout(400);
  for (const language of ['ta', 'hi']) {
    const at = await page.locator('canvas').evaluate((el: HTMLCanvasElement) => (el.clientWidth / el.width) * 1);
    await page.mouse.click(116 * at, 56 * at);
    await expect.poll(async () => (await saved(page)).language).toBe(language);
    await page.waitForTimeout(500);
    await page.screenshot({ path: info.outputPath(`${language}.png`) });
  }
  for (const tab of ['things', 'people', 'story']) {
    await page.evaluate((name) => window.chaiRushGame!.scene.getScenes(true)[0]!.scene.start('Album', { tab: name }), tab);
    await page.waitForTimeout(350);
  }
  await page.screenshot({ path: info.outputPath('story.png') });
});

test('the feel can be tuned while playing, and only when asked', async ({ page }) => {
  await open(page, '/?canvas');
  await expect(page.locator('#tune')).toHaveCount(0);
  await page.goto('about:blank');
  await open(page, '/?canvas#tune');
  await page.locator('#tune summary').click();
  await page.locator('#tune input').nth(7).fill('2');
  await page.locator('#tune summary').click();
  await confirm(page, 'Ride');
  await play(page, 1, 0.3);
  await page.keyboard.up('Space');
  await page.locator('#tune summary').click();
  await expect(page.getByText('Pour speed: 2')).toBeVisible();
  await page.getByText('Reset').click();
  await expect(page.getByText('Pour speed: 1')).toBeVisible();
});
