/** Every tunable number for play. Levels run from 0 (empty) to 1 (brim). Times are in seconds. */
export const balance = {
  pour: {
    /** Level gained per second while pouring into a medium glass. */
    fillRate: 0.55,
    targetMin: 0.5,
    targetMax: 0.85,
    /** Distance from the line that still counts, either side. The Perfect zone is in difficulty.ts. */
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
  /** Starts after a few Perfects (see difficulty.ts). Good keeps the count, as it keeps the streak. */
  rush: {
    duration: 6,
    /** Golden chai pours this many times faster. */
    pourSpeed: 2,
  },
  train: {
    arriveTime: 1.4,
    stayTime: 45,
    /** The whistle blows first, then the train pulls out. */
    whistleTime: 0.8,
    leaveTime: 1.5,
    /** Seconds left when the signal changes. */
    amberAt: 15,
    redAt: 5,
    /** No new passengers this close to departure: they could not be served. */
    lastCall: 2,
  },
  stars: {
    /** Points per served glass. The totals needed are in difficulty.ts. Pay is left out, so later upgrades do not make stars easier. */
    points: { perfect: 3, good: 2, over: 1 },
  },
  monkey: {
    fromTrain: 3,
    /** Chance that an empty window gets the monkey. Once per train at most. */
    chance: 0.12,
    /** Seconds before it grabs some coins and goes. */
    stays: 3.5,
    reward: 15,
    steals: 10,
  },
  tutorial: {
    target: 0.7,
  },
} as const;
