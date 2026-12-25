export type UpgradeId = 'spout' | 'masala' | 'benches' | 'friend' | 'helper';

export const MAX_LEVEL = 5;

/** Coins for levels 1 to 5, before each upgrade's own price factor. */
export const levelCosts: readonly number[] = [300, 900, 1900, 3400, 5400];

export const upgrades: Record<UpgradeId, { price: number }> = {
  spout: { price: 1 },
  masala: { price: 1.1 },
  benches: { price: 0.8 },
  friend: { price: 1 },
  helper: { price: 1.2 },
};

export const upgradeIds = Object.keys(upgrades) as UpgradeId[];

/** What one level does. */
export const effects = {
  /** Added to the Perfect zone. */
  spoutZone: 0.008,
  /** Added to all pay. */
  masalaPay: 0.15,
  benchPatience: 0.1,
  /** Seconds. */
  friendStay: 2,
  /** Seconds between glasses Ravi serves at level 1, and how much faster each level makes him. */
  helperEvery: 16,
  helperFaster: 2,
} as const;

/** Total upgrade levels at which the stall grows: cart, lights, flowers, tea house. */
export const stallStages: readonly number[] = [0, 3, 8, 15];
