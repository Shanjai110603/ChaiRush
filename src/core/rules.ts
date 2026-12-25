import { balance } from '../config/balance';
import type { Difficulty } from '../config/difficulty';
import { PAGE_COUNT } from '../config/story';
import { effects } from '../config/upgrades';
import { difficultyFor } from './difficulty';
import { noUpgrades, type Upgrades } from './economy';
import { specialFor, stationFor } from './stations';
import { travellerDue } from './story';

/** Everything that makes one train play the way it does. */
export interface TrainRules extends Difficulty {
  train: number;
  /** Multiplies pay and tips. */
  pay: number;
  /** Multiplies tips again. */
  tips: number;
  /** The Traveller with the next recipe page is on board. */
  traveller: boolean;
  /** Seconds the train stays. */
  stayTime: number;
  /** Seconds between glasses served by Ravi, or null without him. */
  helperEvery: number | null;
}

export function rulesFor(train: number, owned: Upgrades = noUpgrades(), pages = PAGE_COUNT): TrainRules {
  const difficulty = difficultyFor(train);
  const special = specialFor(train);
  return {
    ...difficulty,
    train,
    perfectZone: difficulty.perfectZone + owned.spout * effects.spoutZone,
    pourSpeed: difficulty.pourSpeed * stationFor(train).drink.pourSpeed,
    patience: difficulty.patience * (1 + owned.benches * effects.benchPatience) * (special?.patience ?? 1),
    pay: (1 + owned.masala * effects.masalaPay) * (special?.pay ?? 1),
    tips: special?.tips ?? 1,
    traveller: travellerDue(train, pages),
    stayTime: balance.train.stayTime + owned.friend * effects.friendStay,
    helperEvery: owned.helper > 0 ? effects.helperEvery - (owned.helper - 1) * effects.helperFaster : null,
  };
}
