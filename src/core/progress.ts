import { noUpgrades, type Purse } from './economy';

export const languages = ['en', 'ta', 'hi'] as const;
export type Language = (typeof languages)[number];

/** What the player keeps between trains and visits. */
export interface Progress extends Purse {
  /** Number of the next train, from 1. */
  train: number;
  tutorialDone: boolean;
  /** Recipe pages found. They always come home in order. */
  pages: number;
  endingSeen: boolean;
  /** Day of the last daily gift. */
  lastGift: string | null;
  /** Null until the player picks one. */
  language: Language | null;
  muted: boolean;
}

export function newProgress(): Progress {
  return {
    train: 1,
    coins: 0,
    tutorialDone: false,
    upgrades: noUpgrades(),
    pages: 0,
    endingSeen: false,
    lastGift: null,
    language: null,
    muted: false,
  };
}
