import { noUpgrades, type Purse } from './economy';

/** What the player keeps between trains and visits. */
export interface Progress extends Purse {
  /** Number of the next train, from 1. */
  train: number;
  tutorialDone: boolean;
}

export function newProgress(): Progress {
  return { train: 1, coins: 0, tutorialDone: false, upgrades: noUpgrades() };
}
