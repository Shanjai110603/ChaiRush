import type { GlassKind } from '../config/glasses';
import { firstGlasses, type Trinket } from '../config/journey';
import type { LifeId, Look } from '../config/people';

export const languages = ['en', 'ta', 'hi'] as const;
export type Language = (typeof languages)[number];

export interface Glass {
  id: number;
  kind: GlassKind;
  /** Journeys made. */
  trips: number;
}

/** A glass that is out in the world. */
export interface Away {
  glass: Glass;
  look: Look;
  /** Evening on which it comes home. */
  back: number;
  trinket: Trinket | null;
}

/** What the player keeps between trains and visits. */
export interface Progress {
  day: number;
  time: 'morning' | 'evening';
  /** Glasses at home, in the order they hang. The first `usableHooks` go out. */
  shelf: Glass[];
  away: Away[];
  nextId: number;
  trinkets: Trinket[];
  /** Story notes home, in order. */
  notes: number;
  /** New glasses already found, by the day they were due. */
  found: number[];
  moments: LifeId[];
  /** Glasses that came home since the start. */
  homecomings: number;
  taught: boolean;
  taughtEvening: boolean;
  /** The blue glass is home. */
  ended: boolean;
  /** Last day `today's train` was finished, and how many glasses came home. */
  daily: { date: string; result: string } | null;
  language: Language | null;
  muted: boolean;
}

export function newProgress(): Progress {
  return {
    day: 1,
    time: 'morning',
    shelf: firstGlasses.map((kind, id) => ({ id, kind, trips: 0 })),
    away: [],
    nextId: firstGlasses.length,
    trinkets: [],
    notes: 0,
    found: [],
    moments: [],
    homecomings: 0,
    taught: false,
    taughtEvening: false,
    ended: false,
    daily: null,
    language: null,
    muted: false,
  };
}
