/** Every tunable number for the pour. Levels run from 0 (empty) to 1 (brim). Times are in seconds. */
export const balance = {
  pour: {
    /** Level gained per second while pouring. */
    fillRate: 0.55,
    targetMin: 0.5,
    targetMax: 0.85,
    /** Distance from the line that still counts, either side, inclusive. */
    perfectZone: 0.04,
    goodZone: 0.13,
    /** Longest step one slow frame may add, so a stutter never causes a spill. */
    maxStep: 0.05,
  },
  kettle: {
    /** Time to reach any column. No tea falls until it arrives. */
    travelTime: 0.1,
  },
  pay: {
    base: 10,
    perfectTip: 8,
    goodTip: 3,
    /** Share of the base paid for an overfull glass. */
    overShare: 0.4,
  },
  window: {
    count: 3,
    /** Empty time after a passenger is served. */
    refillDelay: 0.9,
    /** Time the next passenger takes to settle. */
    arriveTime: 0.2,
  },
} as const;

export type Balance = typeof balance;
