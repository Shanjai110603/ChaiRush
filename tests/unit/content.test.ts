import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { balance } from '../../src/config/balance';
import { stations } from '../../src/config/stations';
import { dailyGift, PAGE_COUNT, pageTrains, travellerArrival } from '../../src/config/story';
import { newProgress } from '../../src/core/progress';
import { rulesFor } from '../../src/core/rules';
import { Stall, type StallEvent } from '../../src/core/stall';
import { specialFor, stationFor } from '../../src/core/stations';
import { giftWaiting, takeGift, travellerDue } from '../../src/core/story';
import { noUpgrades } from '../../src/core/economy';
import { playTrain, seeded, SKILLS } from './bot';

describe('stations', () => {
  it.each([
    [1, 'nilavur'],
    [5, 'nilavur'],
    [6, 'jaipur'],
    [12, 'jaipur'],
    [13, 'mumbai'],
    [21, 'istanbul'],
    [29, 'london'],
    [37, 'tokyo'],
    [500, 'tokyo'],
  ])('train %i stops at %s', (train, id) => expect(stationFor(train).id).toBe(id));

  it('has every picture it names', () => {
    const art = (name: string) => existsSync(`public/assets/art/${name}.svg`);
    for (const { id, looks } of stations) {
      for (const name of [`scene-${id}`, `train-${id}-back`, `train-${id}-front`]) expect(art(name), name).toBe(true);
      for (const look of looks) expect(art(`person-${look}`), look).toBe(true);
    }
    for (let page = 1; page <= PAGE_COUNT; page++) expect(art(`page-${page}`)).toBe(true);
  });

  it('takes special trains in turn, every fifth train', () => {
    expect([4, 5, 10, 15, 20, 21].map((train) => specialFor(train)?.id ?? null)).toEqual([
      null,
      'wedding',
      'night',
      'monsoon',
      'wedding',
      null,
    ]);
    expect(rulesFor(5).tips).toBe(2);
    expect(rulesFor(15).pay).toBeCloseTo(1.4);
  });
});

describe('recipe pages', () => {
  it('sends the Traveller until the page is home', () => {
    expect(travellerDue(1, 0)).toBe(false);
    expect(travellerDue(2, 0)).toBe(true);
    expect(travellerDue(3, 0)).toBe(true);
    expect(travellerDue(3, 1)).toBe(false);
    expect(travellerDue(4, 1)).toBe(true);
    expect(travellerDue(900, PAGE_COUNT)).toBe(false);
  });

  it('has a train for every page, in order', () => {
    expect(pageTrains).toHaveLength(PAGE_COUNT);
    expect([...pageTrains].sort((a, b) => a - b)).toEqual(pageTrains);
  });

  it('brings exactly one Traveller, at the planned arrival', () => {
    const stall = new Stall({ rules: rulesFor(2, noUpgrades(), 0), random: () => 0.5 });
    const types = stall.windows.map((w) => w.passenger.type);
    for (let i = 0; i < 60 * 60; i++) {
      for (const event of stall.update(1 / 60)) {
        if (event.type === 'arrived') types.push(stall.windows[event.column]!.passenger.type);
      }
    }
    expect(types.filter((type) => type === 'traveller')).toHaveLength(1);
    expect(types.indexOf('traveller')).toBe(travellerArrival - 1);
  });

  it('lets a beginner finish the story', () => {
    const random = seeded(5);
    let pages = 0;
    let train = 1;
    for (; train <= 80 && pages < PAGE_COUNT; train++) {
      if (playTrain(SKILLS.beginner, rulesFor(train, noUpgrades(), pages), random).run.pageFound) pages += 1;
    }
    expect(pages).toBe(PAGE_COUNT);
    expect(train).toBeLessThan(60);
  });
});

describe('monkey', () => {
  const withMonkey = () => {
    const stall = new Stall({ rules: { ...rulesFor(3), patience: 100 }, random: () => 0.05 });
    const events: StallEvent[] = [];
    const run = (seconds: number) => {
      for (let time = 0; time < seconds; time += 1 / 60) events.push(...stall.update(1 / 60));
    };
    run(0.3);
    stall.windows[0]!.passenger.patienceLeft = 0.01;
    run(1);
    expect(stall.windows[0]!.phase).toBe('monkey');
    return { stall, events, run };
  };

  it('leaves for a reward when tapped, without pouring', () => {
    const { stall, run, events } = withMonkey();
    stall.press('a', 0);
    run(0.5);
    expect(events).toContainEqual({ type: 'shooed', column: 0, reward: balance.monkey.reward });
    expect(stall.coins).toBe(balance.monkey.reward);
    expect(stall.pouringColumn).toBeNull();
  });

  it('takes a few coins if ignored, never more than there are, and comes once', () => {
    const { stall, run, events } = withMonkey();
    stall.coins = 4;
    run(balance.monkey.stays + 0.1);
    expect(events).toContainEqual({ type: 'stole', column: 0, coins: 4 });
    expect(stall.coins).toBe(0);
    run(30);
    expect(events.filter((e) => e.type === 'monkeyCame')).toHaveLength(1);
  });
});

describe('daily visitor', () => {
  it('gives one gift a day, not before the first train, and never punishes a gap', () => {
    const progress = newProgress();
    expect(takeGift(progress, '2026-01-01')).toBe(0);
    progress.train = 2;
    expect(takeGift(progress, '2026-01-01')).toBe(dailyGift);
    expect(giftWaiting(progress, '2026-01-01')).toBe(false);
    expect(takeGift(progress, '2026-01-01')).toBe(0);
    expect(takeGift(progress, '2026-03-09')).toBe(dailyGift);
    expect(progress.coins).toBe(dailyGift * 2);
  });
});
