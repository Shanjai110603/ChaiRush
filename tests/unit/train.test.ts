import { describe, expect, it } from 'vitest';
import { balance } from '../../src/config/balance';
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
    const { two, three } = balance.stars;
    expect(starsFor({ perfect: 0, good: 0, over: 0 })).toBe(1);
    expect(starsFor({ perfect: 0, good: 0, over: two - 1 })).toBe(1);
    expect(starsFor({ perfect: 0, good: 0, over: two })).toBe(2);
    expect(starsFor({ perfect: 0, good: 0, over: three - 1 })).toBe(2);
    expect(starsFor({ perfect: 0, good: 0, over: three })).toBe(3);
  });

  it('fits three skill levels', () => {
    const average = (skill: Skill) => {
      const random = seeded(7);
      const trains = Array.from({ length: 200 }, (_, i) => playTrain(skill, 1 + (i % 5), random));
      const mean = (pick: (t: (typeof trains)[number]) => number) =>
        trains.reduce((sum, t) => sum + pick(t), 0) / trains.length;
      return {
        stars: mean((t) => t.run.stars),
        served: mean((t) => t.run.served),
        perfect: mean((t) => t.run.stats.perfect),
        points: mean((t) => t.run.stats.perfect * 3 + t.run.stats.good * 2 + t.run.stats.over),
        coins: mean((t) => t.run.stall.coins),
        gaveUp: mean((t) => t.gaveUp),
      };
    };
    const beginner = average(SKILLS.beginner);
    const regular = average(SKILLS.regular);
    const expert = average(SKILLS.expert);
    if (process.env.SHOW_BALANCE) console.table({ beginner, regular, expert });
    expect(beginner.stars).toBeLessThan(2);
    expect(regular.stars).toBeGreaterThan(1.8);
    expect(regular.stars).toBeLessThan(2.6);
    expect(expert.stars).toBeGreaterThan(2.8);
  });
});
