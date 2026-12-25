import { ramp, type Difficulty } from '../config/difficulty';

/** How hard a train is, from its number (counted from 1). */
export function difficultyFor(train: number): Difficulty {
  const { first, full, fullAt } = ramp;
  const share = Math.min(1, Math.max(0, (train - 1) / (fullAt - 1)));
  const between = (key: keyof Difficulty) => first[key] + (full[key] - first[key]) * share;
  return {
    pourSpeed: between('pourSpeed'),
    perfectZone: between('perfectZone'),
    patience: between('patience'),
    rushPerfects: Math.round(between('rushPerfects')),
    twoStars: Math.round(between('twoStars')),
    threeStars: Math.round(between('threeStars')),
  };
}
