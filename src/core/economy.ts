import { levelCosts, MAX_LEVEL, stallStages, upgradeIds, upgrades, type UpgradeId } from '../config/upgrades';

export type Upgrades = Record<UpgradeId, number>;

export interface Purse {
  coins: number;
  upgrades: Upgrades;
}

export function noUpgrades(): Upgrades {
  return { spout: 0, masala: 0, benches: 0, friend: 0, helper: 0 };
}

/** Price of the next level, or null when there is none. */
export function costOf(id: UpgradeId, level: number): number | null {
  const base = levelCosts[level];
  return level >= MAX_LEVEL || base === undefined ? null : Math.round((base * upgrades[id].price) / 10) * 10;
}

export function canBuy(purse: Purse, id: UpgradeId): boolean {
  const cost = costOf(id, purse.upgrades[id]);
  return cost !== null && purse.coins >= cost;
}

/** Buys one level if the player can afford it. Returns whether it did. */
export function buy(purse: Purse, id: UpgradeId): boolean {
  const cost = costOf(id, purse.upgrades[id]);
  if (cost === null || purse.coins < cost) return false;
  purse.coins -= cost;
  purse.upgrades[id] += 1;
  return true;
}

/** How far the stall has grown, from 0 (a cart) to 3 (a tea house). */
export function stallStage(owned: Upgrades): number {
  const total = upgradeIds.reduce((sum, id) => sum + owned[id], 0);
  return stallStages.filter((needed) => total >= needed).length - 1;
}
