export interface Difficulty {
  /** Multiplies how fast every glass fills. */
  pourSpeed: number;
  /** Distance from the line that still counts as Perfect, either side. */
  perfectZone: number;
  /** Multiplies how long every passenger waits. */
  patience: number;
  /** Perfects needed to start Rush. */
  rushPerfects: number;
  /** Points needed for two and three stars. */
  twoStars: number;
  threeStars: number;
}

/** The game starts at `first` and reaches `full` on train `fullAt`, a little harder each train. */
export const ramp: { fullAt: number; first: Difficulty; full: Difficulty } = {
  fullAt: 15,
  first: { pourSpeed: 0.8, perfectZone: 0.055, patience: 1.5, rushPerfects: 3, twoStars: 36, threeStars: 76 },
  full: { pourSpeed: 1.2, perfectZone: 0.04, patience: 0.9, rushPerfects: 5, twoStars: 42, threeStars: 86 },
};
