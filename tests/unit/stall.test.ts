import { beforeEach, describe, expect, it } from 'vitest';
import { balance } from '../../src/config/balance';
import { newGlass } from '../../src/core/pour';
import { Stall, type StallEvent } from '../../src/core/stall';

const STEP = 1 / 60;

function run(stall: Stall, seconds: number): StallEvent[] {
  const events: StallEvent[] = [];
  for (let time = 0; time < seconds; time += STEP) events.push(...stall.update(STEP));
  return events;
}

function pourTo(stall: Stall, column: number, level: number): StallEvent[] {
  const events: StallEvent[] = [];
  for (let i = 0; i < 1000 && glassAt(stall, column).level < level; i++) events.push(...stall.update(STEP));
  return events;
}

function glassAt(stall: Stall, column: number) {
  const window = stall.windows[column];
  if (!window) throw new Error(`no window ${column}`);
  return window.glass;
}

describe('newGlass', () => {
  it('keeps targets in range', () => {
    expect(newGlass(() => 0).target).toBe(balance.pour.targetMin);
    expect(newGlass(() => 1).target).toBeCloseTo(balance.pour.targetMax);
  });
});

describe('Stall', () => {
  let stall: Stall;

  beforeEach(() => {
    stall = new Stall(() => 0.5);
    run(stall, 0.3);
  });

  it('serves a perfect glass, then refills the window with a new one', () => {
    const served = glassAt(stall, 0);
    stall.press('a', 0);
    pourTo(stall, 0, served.target);
    stall.release('a');
    expect(stall.update(0)).toContainEqual({ type: 'judged', column: 0, result: 'perfect', pay: 18, streak: 1 });
    expect(stall.coins).toBe(18);
    expect(stall.windows[0]?.phase).toBe('empty');

    run(stall, balance.window.refillDelay - 0.1);
    expect(stall.windows[0]?.phase).toBe('empty');
    expect(run(stall, 0.2)).toContainEqual({ type: 'arrived', column: 0 });
    expect(glassAt(stall, 0)).not.toBe(served);
    expect(glassAt(stall, 0).level).toBe(0);
  });

  it('lets a short glass be topped up, for good at best', () => {
    const { target } = glassAt(stall, 1);
    stall.press('a', 1);
    pourTo(stall, 1, 0.2);
    stall.release('a');
    expect(stall.windows[1]?.phase).toBe('waiting');
    stall.press('a', 1);
    pourTo(stall, 1, target);
    stall.release('a');
    expect(stall.update(0)).toContainEqual({ type: 'judged', column: 1, result: 'good', pay: 13, streak: 0 });
  });

  it('spills once, and a finger still down does not pour the next glass', () => {
    stall.streak = 4;
    stall.press('a', 1);
    const events = run(stall, 5);
    expect(events.filter((e) => e.type === 'judged')).toEqual([
      { type: 'judged', column: 1, result: 'spill', pay: 0, streak: 0 },
    ]);
    expect(glassAt(stall, 1).level).toBe(0);
  });

  it('does not count a tap that ends before the kettle arrives', () => {
    stall.press('a', 0);
    stall.update(STEP);
    stall.release('a');
    expect(run(stall, 0.5)).toEqual([]);
    expect(glassAt(stall, 0)).toMatchObject({ level: 0, toppedUp: false });
  });

  it('starts pouring when a passenger arrives under a finger already holding', () => {
    stall.press('a', 0);
    pourTo(stall, 0, glassAt(stall, 0).target);
    stall.release('a');
    stall.press('a', 0);
    run(stall, 1.5);
    expect(stall.pouringColumn).toBe(0);
  });

  it('pours one glass at a time and hands over to the second finger', () => {
    stall.press('a', 0);
    stall.press('b', 2);
    pourTo(stall, 0, glassAt(stall, 0).target);
    expect(glassAt(stall, 2).level).toBe(0);
    stall.release('a');
    run(stall, 0.3);
    expect(stall.pouringColumn).toBe(2);
    expect(glassAt(stall, 2).level).toBeGreaterThan(0);
  });

  it('ignores a second finger that leaves early, and unknown columns', () => {
    stall.press('a', 0);
    stall.press('b', 2);
    stall.press('c', 9);
    run(stall, 0.3);
    stall.release('b');
    expect(stall.pouringColumn).toBe(0);
  });

  it('does not judge an interrupted pour', () => {
    stall.press('a', 1);
    pourTo(stall, 1, 0.2);
    stall.cancel();
    expect(run(stall, 0.2).some((e) => e.type === 'judged')).toBe(false);
    expect(glassAt(stall, 1).toppedUp).toBe(false);
  });

  it('limits what one slow frame can pour', () => {
    stall.press('a', 1);
    run(stall, 0.1);
    const before = glassAt(stall, 1).level;
    stall.update(3);
    expect(glassAt(stall, 1).level - before).toBeCloseTo(balance.pour.maxStep * balance.pour.fillRate);
  });
});
