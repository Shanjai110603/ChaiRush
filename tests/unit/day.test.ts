import { describe, expect, it } from 'vitest';
import { firstGlasses, lastDay, newGlasses, noteDays, trinkets, usableHooks } from '../../src/config/journey';
import { lives } from '../../src/config/people';
import { dailyRide, eveningRide, finishEvening, finishMorning, isLastEvening, morningRide, swap, todaysRiders } from '../../src/core/day';
import { newProgress, type Progress } from '../../src/core/progress';
import { seeded } from '../../src/core/random';
import { livesDue, windowX } from '../../src/core/riders';
import { playDay, playRide, SKILLS, type Skill } from './bot';

const glassCount = (p: Progress) => p.shelf.length + p.away.length;

describe('windows', () => {
  it('counts along the carriages', () => {
    expect([0, 1, 2, 3].map(windowX)).toEqual([160, 400, 640, 976]);
  });
});

describe('a day', () => {
  it('sends glasses out in the morning and brings them home in the evening', () => {
    const progress = newProgress();
    const random = seeded(1);
    const { served } = playRide(morningRide(progress), SKILLS.expert, random);
    expect(served.length).toBe(firstGlasses.length);
    finishMorning(progress, served, random);
    expect(progress).toMatchObject({ time: 'evening', shelf: [] });
    expect(progress.away).toHaveLength(5);
    const { gathered } = playRide(eveningRide(progress), SKILLS.expert, random);
    const home = finishEvening(progress, gathered);
    expect(home).toHaveLength(5);
    // The first evening always holds a new glass.
    expect(home.filter(({ newGlass }) => newGlass)).toHaveLength(1);
    expect(progress).toMatchObject({ day: 2, time: 'morning', homecomings: 5 });
    expect(progress.shelf).toHaveLength(6);
    expect(progress.shelf[0]).toMatchObject({ kind: 'cracked', trips: 1 });
  });

  it('meets the same people in reverse in the evening', () => {
    const progress = newProgress();
    const { served } = playRide(morningRide(progress), SKILLS.expert, seeded(1));
    finishMorning(progress, served, seeded(1));
    expect(eveningRide(progress).riders.map(({ look }) => look)).toEqual(served.map(({ rider }) => rider.look).reverse());
  });

  it('keeps a glass that was not caught for another evening', () => {
    const progress = newProgress();
    const { served } = playRide(morningRide(progress), SKILLS.expert, seeded(1));
    finishMorning(progress, served, seeded(1));
    finishEvening(progress, []);
    // Neighbours bring four, so the next day can be played. The other still rides.
    expect(progress.shelf).toHaveLength(4);
    expect(progress.away).toEqual([expect.objectContaining({ back: 2 })]);
  });

  it('keeps today the same however the shelf is arranged', () => {
    const progress = newProgress();
    progress.day = 9;
    progress.shelf = (['plain', 'two', 'curved', 'cutting', 'mug'] as const).map((kind, id) => ({ id, kind, trips: 0 }));
    const before = todaysRiders(progress);
    swap(progress, 0, 4);
    expect(progress.shelf[0]?.kind).toBe('mug');
    expect(todaysRiders(progress)).toEqual(before);
  });

  it('sends no more glasses than there are hooks', () => {
    const progress = newProgress();
    progress.shelf = Array.from({ length: 16 }, (_, id) => ({ id, kind: 'plain', trips: 0 }));
    expect(morningRide(progress).queue).toHaveLength(usableHooks);
  });

  it("gives everyone the same train on a date", () => {
    expect(dailyRide('2026-1-2').riders).toEqual(dailyRide('2026-1-2').riders);
    expect(dailyRide('2026-1-2').riders).not.toEqual(dailyRide('2026-1-3').riders);
  });
});

describe('lives', () => {
  it('waits for the step before', () => {
    expect(livesDue(30, []).map(({ id }) => id)).toEqual(['student1', 'guard1', 'strangers1']);
    expect(livesDue(30, ['student1']).map(({ id }) => id)).toContain('student2');
    expect(livesDue(17, ['student1']).map(({ id }) => id)).not.toContain('student2');
  });
});

/** Plays days until the blue glass is home. */
function story(skill: Skill, seed: number) {
  const progress = newProgress();
  const random = seeded(seed);
  const days = [];
  while (!progress.ended && progress.day < 60) {
    const before = glassCount(progress);
    const day = playDay(progress, skill, random);
    // Only clay cups may leave for good, and only new glasses and potter's cups may arrive.
    expect(glassCount(progress)).toBeGreaterThanOrEqual(before - 3);
    days.push(day);
  }
  return { progress, days };
}

describe('the whole story', () => {
  const mean = (list: number[]) => Number((list.reduce((a, b) => a + b, 0) / list.length).toFixed(2));
  const table = Object.fromEntries(
    Object.entries(SKILLS).map(([name, skill]) => {
      const runs = [1, 2, 3, 4, 5, 6].map((seed) => story(skill, seed));
      const all = runs.flatMap(({ days }) => days);
      const late = runs.flatMap(({ days }) => days.slice(15));
      const share = (quality: string) =>
        mean(late.map((d) => d.morning.served.filter((s) => s.quality === quality).length / Math.max(1, d.morning.served.length)));
      return [
        name,
        {
          endsOn: mean(runs.map(({ progress }) => progress.day - 1)),
          notes: Math.min(...runs.map(({ progress }) => progress.notes)),
          lives: Math.min(...runs.map(({ progress }) => progress.moments.length)),
          glasses: mean(runs.map(({ progress }) => glassCount(progress))),
          trinkets: mean(runs.map(({ progress }) => progress.trinkets.length)),
          served1: mean(runs.flatMap(({ days }) => days.slice(0, 7).map((d) => d.morning.served.length))),
          served4: mean(late.map((d) => d.morning.served.length)),
          morning: mean(late.map((d) => d.morning.seconds)),
          evening: mean(late.map((d) => d.evening.seconds)),
          home: mean(all.map((d) => d.home.length)),
          just: share('just'),
          perfect: share('perfect'),
          good: share('good'),
          untidy: share('untidy'),
          golden: mean(late.map((d) => d.morning.events.filter((e) => e.type === 'golden').length)),
        },
      ];
    }),
  );
  if (process.env.SHOW_BALANCE) console.log(JSON.stringify(table, null, 1));

  it('can be finished by everyone, close to the planned day', () => {
    for (const player of Object.values(table)) {
      expect(player.notes).toBe(noteDays.length);
      expect(player.endsOn).toBeGreaterThanOrEqual(lastDay);
      expect(player.endsOn).toBeLessThan(lastDay + 4);
    }
  });

  it('rewards skill without locking anyone out', () => {
    const { beginner, regular, expert } = table;
    expect(beginner!.served4).toBeGreaterThan(6);
    expect(expert!.just).toBeGreaterThan(regular!.just);
    expect(regular!.just).toBeGreaterThan(beginner!.just);
    expect(beginner!.trinkets).toBeGreaterThan(trinkets.length * 0.6);
    expect(beginner!.lives).toBeGreaterThan(lives.length - 3);
  });

  it('keeps a day short', () => {
    for (const player of Object.values(table)) {
      expect(player.morning).toBeLessThan(80);
      expect(player.evening).toBeLessThan(50);
    }
  });

  it('brings every new glass home', () => {
    expect(story(SKILLS.beginner, 9).progress.found).toHaveLength(Object.keys(newGlasses).length);
  });

  it('puts the blue glass on the last train only when every note is home', () => {
    const progress = newProgress();
    progress.day = lastDay;
    expect(isLastEvening(progress)).toBe(false);
    progress.notes = noteDays.length;
    expect(isLastEvening(progress)).toBe(true);
    expect(eveningRide(progress).riders.at(-1)?.returning?.blue).toBe(true);
  });
});
