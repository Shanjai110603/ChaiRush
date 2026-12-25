export type GlassKind = 'plain' | 'cracked' | 'cutting' | 'two' | 'curved' | 'mug' | 'bowl' | 'clay';
export type Place = 'jaipur' | 'mumbai' | 'istanbul' | 'london' | 'tokyo';

export interface GlassStyle {
  /** Share of the glass filled each second. */
  rate: number;
  /** The rate changes with the level, for glasses that are not straight. */
  shape?: (level: number) => number;
  /** A fixed line instead of a note from the tune. */
  line?: number;
  /** A first line to stop at before the main one. */
  firstLine?: number;
  /** The train creeps this far while one stream fills a row of cups. */
  creep?: number;
  cups?: number;
  /** The tea cannot be seen. */
  hidden?: boolean;
  /** Level lost each second while nobody pours. */
  leak?: number;
  /** Goes out once and never comes home. */
  once?: boolean;
  /** Added to the Perfect zone. */
  zone?: number;
  /** Where the first one comes from. */
  from?: Place;
}

export const glassStyles: Record<GlassKind, GlassStyle> = {
  plain: { rate: 0.62 },
  cracked: { rate: 0.62, leak: 0.05 },
  cutting: { rate: 0.42, line: 0.9, creep: 187, cups: 4, from: 'mumbai' },
  two: { rate: 0.6, firstLine: 0.36, from: 'jaipur' },
  curved: { rate: 0.62, shape: (level) => (level < 0.42 ? 0.7 : level < 0.68 ? 1.6 : 0.9), from: 'istanbul' },
  mug: { rate: 0.38, from: 'london' },
  bowl: { rate: 0.5, hidden: true, zone: 0.03, from: 'tokyo' },
  clay: { rate: 0.72, once: true, zone: 0.01 },
};

/** Line heights, lowest to highest. Each is a note of a five-note scale, 24 semitones to a full glass. */
export const noteHeights: readonly number[] = [0.5, 0.583, 0.667, 0.792, 0.858];
