import { describe, expect, it } from 'vitest';
import { balance } from '../../src/config/balance';
import { ramp } from '../../src/config/difficulty';
import { difficultyFor } from '../../src/core/difficulty';
import { rulesFor } from '../../src/core/rules';
import { starsFor, TrainRun, type TrainEvent } from '../../src/core/train';
import { playTrain, seeded, SKILLS, type Skill } from './bot';

const STEP = 1 / 60;

function run(train: TrainRun, seconds: number): TrainEvent[] {
  const events: TrainEvent[] = [];
  for (let time = 0; time < seconds; time += STEP) events.push(...train.update(STEP));
  return events;
}

function stopped(options = {}): TrainRun {
  const train = new TrainRun({ random: () => 0.5, ...options });
  run(train, balance.train.arriveTime + 0.05);
  expect(train.phase).toBe('stopped');
  return train;
}

describe('TrainRun', () => {
  it('goes through every phase in order', () => {
    const phases = run(new TrainRun(), 60).flatMap((e) => (e.type === 'phase' ? [e.phase] : []));
    expect(phases).toEqual(['stopped', 'whistling', 'leaving', 'gone']);
  });

  it.each([
    [balance.train.amberAt + 0.01, 'green'],
    [balance.train.amberAt, 'amber'],
    [balance.train.redAt + 0.01, 'amber'],
    [balance.train.redAt, 'red'],
  ])('with %s seconds left the signal is %s', (timeLeft, signal) => {
    const train = stopped();
    train.timeLeft = timeLeft;
    expect(train.signal).toBe(signal);
  });

  it('waits for a glass that is being poured, then leaves', () => {
    const train = stopped();
    train.timeLeft = 0.3;
    train.press('a', 1);
    run(train, 0.8);
    expect(train.phase).toBe('stopped');
    train.release('a');
    run(train, 0.1);
    expect(train.phase).toBe('whistling');
  });

  it('ignores presses once it is leaving', () => {
    const train = stopped();
    train.timeLeft = 0;
    run(train, 0.1);
    train.press('a', 0);
    run(train, 0.5);
    expect(train.stall.pouringColumn).toBeNull();
  });

  it('takes on nobody new just before departure', () => {
    const train = stopped();
    train.timeLeft = balance.train.lastCall;
    train.stall.windows[0]!.passenger.patienceLeft = 0.01;
    expect(run(train, balance.train.lastCall).some((e) => e.type === 'arrived')).toBe(false);
  });

  it('holds the clock during the tutorial', () => {
    const train = stopped({ tutorial: true });
    run(train, 100);
    expect(train.timeLeft).toBe(balance.train.stayTime);
  });
});

describe('stars', () => {
  it('changes at the thresholds and is never below one', () => {
    const level = difficultyFor(1);
    const stars = (over: number) => starsFor({ perfect: 0, good: 0, over }, level);
    expect(stars(0)).toBe(1);
    expect(stars(level.twoStars - 1)).toBe(1);
    expect(stars(level.twoStars)).toBe(2);
    expect(stars(level.threeStars - 1)).toBe(2);
    expect(stars(level.threeStars)).toBe(3);
  });

  it.each([1, 4, 9, 16, 31, 44])('fits three skill levels on train %i', (train) => {
    const average = (skill: Skill) => {
      const random = seeded(7);
      const trains = Array.from({ length: 80 }, () => playTrain(skill, rulesFor(train), random));
      const mean = (pick: (t: (typeof trains)[number]) => number) =>
        Number((trains.reduce((sum, t) => sum + pick(t), 0) / trains.length).toFixed(2));
      return {
        stars: mean((t) => t.run.stars),
        served: mean((t) => t.run.served),
        perfect: mean((t) => t.run.stats.perfect),
        points: mean((t) => t.run.stats.perfect * 3 + t.run.stats.good * 2 + t.run.stats.over),
        coins: mean((t) => t.run.stall.coins),
        gaveUp: mean((t) => t.gaveUp),
        rushes: mean((t) => t.rushes),
      };
    };
    const beginner = average(SKILLS.beginner);
    const regular = average(SKILLS.regular);
    const expert = average(SKILLS.expert);
    if (process.env.SHOW_BALANCE) console.table({ beginner, regular, expert });
    expect(beginner.stars).toBeLessThan(2);
    expect(regular.stars).toBeGreaterThan(1.8);
    expect(regular.stars).toBeLessThan(2.7);
    expect(expert.stars).toBeGreaterThan(2.8);
  });
});

describe('difficultyFor', () => {
  it('starts gentle, gets harder every train, then stays level', () => {
    expect(difficultyFor(1)).toEqual(ramp.first);
    expect(difficultyFor(ramp.fullAt)).toEqual(ramp.full);
    expect(difficultyFor(ramp.fullAt + 50)).toEqual(ramp.full);
    for (let train = 2; train <= ramp.fullAt; train++) {
      const before = difficultyFor(train - 1);
      const now = difficultyFor(train);
      expect(now.pourSpeed).toBeGreaterThan(before.pourSpeed);
      expect(now.perfectZone).toBeLessThan(before.perfectZone);
      expect(now.patience).toBeLessThan(before.patience);
    }
  });
});
