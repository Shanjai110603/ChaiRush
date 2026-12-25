import { balance } from '../config/balance';
import type { Difficulty } from '../config/difficulty';
import { effects } from '../config/upgrades';
import { difficultyFor } from './difficulty';
import { noUpgrades, type Upgrades } from './economy';

/** Everything that makes one train play the way it does. */
export interface TrainRules extends Difficulty {
  train: number;
  /** Multiplies pay and tips. */
  pay: number;
  /** Seconds the train stays. */
  stayTime: number;
  /** Seconds between glasses served by Ravi, or null without him. */
  helperEvery: number | null;
}

export function rulesFor(train: number, owned: Upgrades = noUpgrades()): TrainRules {
  const difficulty = difficultyFor(train);
  return {
    ...difficulty,
    train,
    perfectZone: difficulty.perfectZone + owned.spout * effects.spoutZone,
    patience: difficulty.patience * (1 + owned.benches * effects.benchPatience),
    pay: 1 + owned.masala * effects.masalaPay,
    stayTime: balance.train.stayTime + owned.friend * effects.friendStay,
    helperEvery: owned.helper > 0 ? effects.helperEvery - (owned.helper - 1) * effects.helperFaster : null,
  };
}
