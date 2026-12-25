import { describe, expect, it } from 'vitest';
import { glassStyles, noteHeights, type GlassKind } from '../../src/config/glasses';
import { ride as numbers } from '../../src/config/ride';
import type { Role } from '../../src/config/people';
import { Ride, type RideEvent, type RideOptions, type Rider } from '../../src/core/ride';

const STEP = 1 / 120;
const person = (x: number, role: Role = 'regular', wants: GlassKind | null = null): Rider => ({ look: 'uncle', role, x, wants });

function run(ride: Ride, seconds: number): RideEvent[] {
  const events: RideEvent[] = [];
  for (let time = 0; time < seconds; time += STEP) events.push(...ride.update(STEP));
  return events;
}

const make = (queue: GlassKind[], riders: Rider[] = [person(0), person(800), person(1600)], more: Partial<RideOptions> = {}) =>
  new Ride({ mode: 'morning', riders, queue, notes: [2], day: 30, ...more });

/** Presses so the train stops `off` units past a rider, and waits for it to stop. */
function catchAt(ride: Ride, x: number, off = 0): RideEvent[] {
  const events: RideEvent[] = [];
  while (ride.position + (ride.speed * numbers.brakeTime) / 2 < x + off) events.push(...ride.update(STEP / 8));
  ride.press();
  for (let i = 0; i < 60 && ride.phase === 'braking'; i++) events.push(...ride.update(STEP));
  return events;
}

/** Pours until the level is `off` from the line, then lets go. */
function pourTo(ride: Ride, off = 0): RideEvent[] {
  const events: RideEvent[] = [];
  for (let i = 0; i < 2000 && ride.phase === 'pouring' && ride.level < ride.line + off; i++) events.push(...ride.update(STEP / 8));
  ride.release();
  events.push(...ride.update(0));
  return events;
}
const served = (events: RideEvent[]) => events.filter((e) => e.type === 'served');

describe('catching', () => {
  it('stops the train under the spout and pours', () => {
    const ride = make(['plain']);
    expect(catchAt(ride, 0)).toContainEqual({ type: 'caught', rider: 0, clean: true });
    expect(ride.phase).toBe('pouring');
    expect(ride.speed).toBe(0);
    expect(ride.offset).toBeCloseTo(0);
  });

  const { clean, help, reach, early } = numbers.catch;
  it.each([
    [clean + help - 4, true],
    [clean + help + 4, false],
    [-(clean + help - 4), true],
    [-(reach + help - 4), false],
  ])('stopping %s units off is clean: %s', (off, isClean) => {
    expect(catchAt(make(['plain']), 0, off)).toContainEqual({ type: 'caught', rider: 0, clean: isClean });
  });

  it('misses beyond reach, and the train rolls on after letting go', () => {
    const ride = make(['plain']);
    expect(catchAt(ride, 0, -(early + 20))).toContainEqual({ type: 'empty' });
    expect(ride.caught).toBeNull();
    ride.release();
    run(ride, 0.5);
    expect(ride.position).toBeGreaterThan(-60);
  });

  it('rolls on to the glass when pressed a little too soon', () => {
    const ride = make(['plain']);
    expect(catchAt(ride, 0, -(reach + help + 60))).toContainEqual({ type: 'caught', rider: 0, clean: false });
    expect(served(pourTo(ride))).toEqual([expect.objectContaining({ quality: 'good' })]);
  });

  it('eases back when pressed a little too late', () => {
    const ride = make(['plain']);
    expect(catchAt(ride, 0, reach + help + 12)).toContainEqual({ type: 'caught', rider: 0, clean: false });
  });

  it.each([1, 8, 30])('never jerks when pressed, on day %i', (day) => {
    for (const off of [-120, -60, -30, 0, 30, 60]) {
      const ride = make(['plain'], undefined, { day });
      while (ride.position + (ride.speed * numbers.brakeTime) / 2 < off) ride.update(1 / 960);
      const { speed, position } = ride;
      ride.press();
      ride.update(1 / 480);
      expect(Math.abs((ride.position - position) * 480 - speed)).toBeLessThan(speed * 0.12);
    }
  });

  it('helps more on the first day', () => {
    expect(catchAt(make(['plain'], undefined, { day: 1 }), 0, 60)).toContainEqual({ type: 'caught', rider: 0, clean: true });
  });

  it('lets people pass who are not caught', () => {
    const events = run(make(['plain']), 12);
    expect(events.filter((e) => e.type === 'passed').map((e) => e.rider)).toEqual([0, 1, 2]);
    expect(events.at(-1)).toEqual({ type: 'ended' });
  });

  it('leaves sleepers alone', () => {
    const ride = make(['plain'], [person(0, 'sleeper'), person(800)]);
    ride.steam = 3;
    expect(catchAt(ride, 0)).toContainEqual({ type: 'hushed', rider: 0 });
    expect(ride).toMatchObject({ steam: 0, sent: 0, caught: null });
  });

  it('gives a glass to the monkey without pouring', () => {
    const ride = make(['plain', 'plain'], [person(0, 'monkey'), person(800)]);
    expect(catchAt(ride, 0)).toContainEqual({ type: 'stolen', rider: 0, glass: 0 });
    expect(ride.sent).toBe(1);
  });
});

describe('pouring', () => {
  const zone = numbers.pour.perfect;
  const { good } = numbers.pour;
  it.each([
    [0, 'perfect'],
    [zone + numbers.pour.late - 0.004, 'perfect'],
    [-(zone - 0.004), 'perfect'],
    [zone + numbers.pour.late + 0.004, 'good'],
    [-(zone + 0.004), 'good'],
    [good - 0.004, 'good'],
    [good + 0.004, 'untidy'],
  ])('letting go %s from the line is %s', (off, quality) => {
    const ride = make(['plain']);
    catchAt(ride, 0);
    expect(served(pourTo(ride, off))).toEqual([expect.objectContaining({ quality, rider: 0, kind: 'plain', glass: 0 })]);
  });

  it('is good at best after a rough catch', () => {
    const ride = make(['plain']);
    catchAt(ride, 0, numbers.catch.clean + numbers.catch.help + 8);
    expect(served(pourTo(ride))).toEqual([expect.objectContaining({ quality: 'good' })]);
  });

  it('spills at the brim by itself', () => {
    const ride = make(['plain']);
    catchAt(ride, 0);
    expect(served(run(ride, 3))).toEqual([expect.objectContaining({ quality: 'untidy', level: 1 })]);
  });

  it('waits a moment after a short pour, for good at best', () => {
    const ride = make(['plain']);
    catchAt(ride, 0);
    expect(pourTo(ride, -0.3)).toContainEqual({ type: 'paused', rider: 0, short: true });
    run(ride, 0.3);
    expect(ride.position).toBeCloseTo(0);
    ride.press();
    expect(served(pourTo(ride))).toEqual([expect.objectContaining({ quality: 'good' })]);
  });

  it('serves a short glass untidily if the thumb stays away', () => {
    const ride = make(['plain']);
    catchAt(ride, 0);
    pourTo(ride, -0.3);
    expect(served(run(ride, numbers.pour.linger + 0.1))).toEqual([expect.objectContaining({ quality: 'untidy' })]);
  });

  it('is just right when the glass is the one they love', () => {
    const ride = make(['plain'], [person(0, 'regular', 'plain')]);
    catchAt(ride, 0);
    expect(served(pourTo(ride))).toEqual([expect.objectContaining({ quality: 'just' })]);
  });

  it('does not judge a pour the system interrupted', () => {
    const ride = make(['plain']);
    catchAt(ride, 0);
    run(ride, 0.2);
    ride.cancel();
    expect(served(run(ride, 5))).toEqual([]);
    ride.press();
    expect(served(pourTo(ride))).toEqual([expect.objectContaining({ quality: 'perfect' })]);
  });
});

describe('learning', () => {
  it('waits at the first people, and lets nobody be missed', () => {
    const ride = make(['plain', 'plain'], undefined, { patient: 1, day: 1 });
    run(ride, 30);
    expect(ride.position).toBeCloseTo(0, 0);
    ride.press();
    expect(run(ride, 0.3)).toContainEqual({ type: 'caught', rider: 0, clean: true });
    pourTo(ride, -0.4);
    run(ride, 10);
    expect(ride.phase).toBe('lingering');
    ride.press();
    pourTo(ride);
    expect(ride.done.has(0)).toBe(true);
    run(ride, 20);
    expect(ride.phase).toBe('ended');
  });
});

describe('glasses', () => {
  it('needs two stops for two lines', () => {
    const ride = make(['two']);
    catchAt(ride, 0);
    expect(pourTo(ride)).toContainEqual({ type: 'paused', rider: 0, short: false });
    ride.press();
    ride.update(0);
    expect(served(pourTo(ride))).toEqual([expect.objectContaining({ quality: 'perfect' })]);
  });

  it('creeps along four cups in one pour', () => {
    const ride = make(['cutting']);
    catchAt(ride, 0);
    expect(served(pourTo(ride))).toHaveLength(1);
    expect(ride.position).toBeGreaterThan(90);
  });

  it('fills a curved glass fastest at the waist', () => {
    const { shape } = glassStyles.curved;
    expect(shape!(0.55)).toBeGreaterThan(shape!(0.2));
    expect(shape!(0.55)).toBeGreaterThan(shape!(0.9));
  });

  it('leaves room to spill above every note', () => {
    for (const height of noteHeights) expect(height + numbers.pour.good).toBeLessThan(1);
  });

  it('ends the train when the shelf is empty', () => {
    const ride = make(['plain']);
    catchAt(ride, 0);
    pourTo(ride);
    expect(run(ride, 0.3)).toContainEqual({ type: 'ended' });
  });
});

describe('steam', () => {
  it('turns golden after enough clean glasses, and then lets go by itself', () => {
    const many = Array.from({ length: 14 }, (_, i) => person(i * 800));
    const ride = make(Array.from({ length: 14 }, () => 'plain' as const), many);
    let events: RideEvent[] = [];
    for (let i = 0; i < numbers.steam.golden; i++) {
      catchAt(ride, i * 800);
      events = pourTo(ride);
    }
    expect(events).toContainEqual({ type: 'golden' });
    for (let i = 0; i < numbers.steam.goldenRiders; i++) {
      const x = (numbers.steam.golden + i) * 800;
      catchAt(ride, x, 60);
      events = run(ride, 2);
      expect(served(events)).toEqual([expect.objectContaining({ quality: 'perfect' })]);
      ride.release();
    }
    expect(events).toContainEqual({ type: 'goldenOver' });
  });
});

describe('evening', () => {
  const holder = (x: number, blue = false): Rider => ({ ...person(x), returning: { index: 0, kind: 'plain', full: false, blue } });

  it('gathers a glass when the tray meets it', () => {
    const ride = make([], [holder(0)], { mode: 'evening' });
    catchAt(ride, 0);
    expect(pourTo(ride)).toContainEqual({ type: 'gathered', rider: 0, quality: 'perfect' });
  });

  it('still gathers a glass that was pushed too far', () => {
    const ride = make([], [holder(0)], { mode: 'evening' });
    catchAt(ride, 0);
    expect(run(ride, 3)).toContainEqual({ type: 'gathered', rider: 0, quality: 'untidy' });
  });

  it('passes over people who only wave', () => {
    const ride = make([], [person(0), holder(800)], { mode: 'evening' });
    expect(catchAt(ride, 0)).toContainEqual({ type: 'empty' });
  });

  it('waits for ever at the last window, and never leaves', () => {
    const ride = make([], [holder(0), holder(800, true)], { mode: 'evening', last: true });
    run(ride, 60);
    expect(ride.phase).toBe('still');
    expect(ride.position).toBe(800);
    ride.press();
    ride.update(0);
    expect(pourTo(ride)).toContainEqual({ type: 'gathered', rider: 1, quality: 'perfect' });
    expect(ride.phase).toBe('ended');
    run(ride, 5);
    expect(ride.position).toBe(800);
  });
});
