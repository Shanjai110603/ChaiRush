import { describe, expect, it } from 'vitest';
import { balance } from '../../src/config/balance';
import { MAX_LEVEL, upgradeIds } from '../../src/config/upgrades';
import { buy, canBuy, costOf, noUpgrades, stallStage, type Purse } from '../../src/core/economy';
import { rulesFor } from '../../src/core/rules';
import { Stall, type StallEvent } from '../../src/core/stall';
import { playTrain, seeded, SKILLS, type Skill } from './bot';

const purse = (coins: number): Purse => ({ coins, upgrades: noUpgrades() });

describe('buying', () => {
  it('takes the exact price and raises the level', () => {
    const cost = costOf('spout', 0)!;
    const mine = purse(cost);
    expect(buy(mine, 'spout')).toBe(true);
    expect(mine).toMatchObject({ coins: 0, upgrades: { spout: 1 } });
  });

  it('refuses when one coin short, and past the top level', () => {
    const mine = purse(costOf('helper', 0)! - 1);
    expect(canBuy(mine, 'helper')).toBe(false);
    expect(buy(mine, 'helper')).toBe(false);
    mine.coins = 1e6;
    mine.upgrades.helper = MAX_LEVEL;
    expect(buy(mine, 'helper')).toBe(false);
    expect(mine.coins).toBe(1e6);
  });

  it('grows the stall from cart to tea house', () => {
    const owned = noUpgrades();
    expect(stallStage(owned)).toBe(0);
    owned.spout = 3;
    expect(stallStage(owned)).toBe(1);
    for (const id of upgradeIds) owned[id] = MAX_LEVEL;
    expect(stallStage(owned)).toBe(3);
  });
});

describe('upgrade effects', () => {
  it('changes the rules as designed', () => {
    const plain = rulesFor(21);
    const all = rulesFor(21, { spout: 5, masala: 5, benches: 5, friend: 5, helper: 5 });
    expect(all.perfectZone).toBeCloseTo(plain.perfectZone + 0.04);
    expect(all.perfectZone).toBeLessThan(balance.pour.goodZone);
    expect(all.pay).toBeCloseTo(1.75);
    expect(all.patience).toBeCloseTo(plain.patience * 1.5);
    expect(all.stayTime).toBe(55);
    expect(plain.helperEvery).toBeNull();
    expect(rulesFor(21, { ...noUpgrades(), helper: 1 }).helperEvery).toBe(16);
    expect(all.helperEvery).toBe(8);
  });

  it('lets Ravi serve on time, but never a glass the player holds', () => {
    const rules = { ...rulesFor(1, { ...noUpgrades(), helper: 5 }), patience: 100 };
    const stall = new Stall({ rules, random: () => 0.5 });
    const events: StallEvent[] = [];
    const run = (seconds: number) => {
      for (let time = 0; time < seconds; time += 1 / 60) events.push(...stall.update(1 / 60));
    };
    run(7.9);
    expect(events).toEqual([]);
    stall.streak = 2;
    stall.press('a', 0);
    stall.press('b', 1);
    run(0.2);
    expect(events).toContainEqual({ type: 'helped', column: 2, pay: 13 });
    expect(stall.streak).toBe(2);
  });
});

/** Plays 60 trains, buying the cheapest upgrade whenever it can. */
function career(skill: Skill, seed: number) {
  const random = seeded(seed);
  const mine = purse(0);
  const boughtOn: number[] = [];
  const earned: number[] = [];
  for (let train = 1; train <= 60; train++) {
    const { run } = playTrain(skill, rulesFor(train, mine.upgrades), random);
    mine.coins += run.stall.coins;
    earned.push(run.stall.coins);
    for (;;) {
      const next = upgradeIds
        .filter((id) => mine.upgrades[id] < MAX_LEVEL)
        .sort((a, b) => costOf(a, mine.upgrades[a])! - costOf(b, mine.upgrades[b])!)[0];
      if (!next || !buy(mine, next)) break;
      boughtOn.push(train);
    }
  }
  const mean = (list: number[]) => Math.round(list.reduce((a, b) => a + b, 0) / list.length);
  return {
    bought: boughtOn.length,
    firstOn: boughtOn[0] ?? 0,
    tenthOn: boughtOn[9] ?? 0,
    lastOn: boughtOn.at(-1) ?? 0,
    trainsEach: Number(((boughtOn.at(-1) ?? 60) / Math.max(1, boughtOn.length)).toFixed(2)),
    earlyPay: mean(earned.slice(0, 5)),
    latePay: mean(earned.slice(-10)),
  };
}

describe('economy over 60 trains', () => {
  it('keeps the next upgrade two to three trains away for a regular player', () => {
    const table = {
      beginner: career(SKILLS.beginner, 1),
      regular: career(SKILLS.regular, 2),
      expert: career(SKILLS.expert, 3),
    };
    if (process.env.SHOW_BALANCE) console.table(table);
    expect(table.regular.firstOn).toBeLessThanOrEqual(2);
    expect(table.regular.trainsEach).toBeGreaterThan(1.7);
    expect(table.regular.trainsEach).toBeLessThan(3);
    // Nobody is locked out, and nobody finishes at once.
    expect(table.beginner.bought).toBeGreaterThan(9);
    expect(table.expert.lastOn).toBeGreaterThan(25);
  });
});
