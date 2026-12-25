import type { GlassKind } from './glasses';

/** The day of the last evening, if every note is home. */
export const lastDay = 30;
export const hooks = 12;
/** One hook stays empty for the blue glass. */
export const usableHooks = hooks - 1;

export const firstGlasses: readonly GlassKind[] = ['cracked', 'plain', 'plain', 'plain', 'plain'];

/** Days on which a new glass comes home inside another. */
export const newGlasses: Readonly<Record<number, GlassKind>> = {
  1: 'plain',
  3: 'cutting',
  5: 'two',
  7: 'plain',
  8: 'curved',
  11: 'cutting',
  13: 'mug',
  15: 'two',
  17: 'bowl',
  19: 'curved',
  22: 'mug',
  25: 'bowl',
};

/** Days on which a piece of the story comes home. A missed one comes the next evening. */
export const noteDays: readonly number[] = [4, 9, 12, 16, 20, 24, 28];

/** From this day people show the glass they would love, and the potter brings clay cups. */
export const wantsFrom = 5;
export const potter = { fromDay: 10, cups: 2 };

export const trinkets = [
  'flower', 'ticket', 'feather', 'shell', 'button', 'marble',
  'leaf', 'key', 'bell', 'kite', 'thread', 'bird',
  'whistle', 'star', 'sweet', 'boat',
] as const;
export type Trinket = (typeof trinkets)[number];

/** How a glass was poured decides when it comes home, and the chance of something inside. */
export const homecoming = {
  just: { tonight: 1, gift: 0.32 },
  perfect: { tonight: 0.9, gift: 0.16 },
  good: { tonight: 0.72, gift: 0.08 },
  untidy: { tonight: 0.55, gift: 0.04 },
} as const;
/** The shelf never opens a day with fewer glasses than this. */
export const fewest = 4;
/** A glass that misses its evening comes this many days later at most. */
export const latest = 2;

export type Season = 'summer' | 'rain' | 'mist' | 'festival' | 'harvest';
const seasonStarts: readonly { from: number; season: Season }[] = [
  { from: 1, season: 'summer' },
  { from: 7, season: 'rain' },
  { from: 13, season: 'mist' },
  { from: 19, season: 'festival' },
  { from: 25, season: 'harvest' },
];
/** After the story the year goes round again. */
export function seasonOf(day: number): Season {
  const inYear = ((day - 1) % lastDay) + 1;
  return seasonStarts.filter(({ from }) => inYear >= from).at(-1)?.season ?? 'summer';
}
/** Rain leaves a little water in every glass. */
export const rainLevel = 0.06;

export const liveries = ['nilavur', 'jaipur', 'mumbai', 'istanbul', 'london', 'tokyo'] as const;
export type Livery = (typeof liveries)[number];
export const liveryOf = (day: number): Livery => liveries[(day - 1) % liveries.length] ?? 'nilavur';
