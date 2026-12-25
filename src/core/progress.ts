/** What the player keeps between trains. */
export interface Progress {
  /** Number of the next train, from 1. */
  train: number;
  coins: number;
  tutorialDone: boolean;
}

export function newProgress(): Progress {
  return { train: 1, coins: 0, tutorialDone: false };
}
