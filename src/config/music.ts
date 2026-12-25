import type { StationId } from './stations';

export interface Tune {
  /** Eighth notes per minute. */
  tempo: number;
  /** Frequency of the first note of the scale. */
  root: number;
  /** Semitones above the root. */
  scale: readonly number[];
  /** Scale steps, one per eighth note. A dot is a rest. */
  melody: string;
  /** Scale steps, one per half bar (four eighths). */
  bass: string;
  voice: 'pluck' | 'reed' | 'bell';
  ambience: 'birds' | 'crowd' | 'sea' | 'rain' | 'crickets';
}

/** Original tunes, one loop per station. */
export const tunes: Record<StationId, Tune> = {
  nilavur: {
    tempo: 200,
    root: 293.66,
    scale: [0, 2, 4, 7, 9],
    melody: '0.24.32. 0.12.... 2.45.42. 3.21.... 0.24.56. 5.42.3.. 4.32.12. 0.......',
    bass: '0 0 3 3 0 0 3 0 4 4 3 3 0 3 0 0',
    voice: 'pluck',
    ambience: 'birds',
  },
  jaipur: {
    tempo: 216,
    root: 261.63,
    scale: [0, 1, 4, 5, 7, 8, 11],
    melody: '0.12.21. 2.343.2. 4.543.2. 1.0..... 4.56.54. 3.454.3. 2.321.0. 1.0.....',
    bass: '0 0 0 4 3 3 0 0 4 4 3 3 0 4 0 0',
    voice: 'reed',
    ambience: 'crowd',
  },
  mumbai: {
    tempo: 248,
    root: 329.63,
    scale: [0, 2, 3, 5, 7, 9, 10],
    melody: '0.0.2.4. 3.2.0... 4.4.6.4. 3.4.2... 0.2.4.7. 6.4.3... 4.3.2.6. 0...0...',
    bass: '0 4 0 4 3 6 3 0 0 4 6 3 4 4 0 0',
    voice: 'pluck',
    ambience: 'sea',
  },
  istanbul: {
    tempo: 192,
    root: 277.18,
    scale: [0, 2, 3, 6, 7, 8, 11],
    melody: '0..23.2. 4..3.2.. 5.4.3.4. 2..1.0.. 4..56.5. 4.3.2.3. 4..32.1. 0.......',
    bass: '0 0 4 4 3 3 0 0 5 5 4 4 3 4 0 0',
    voice: 'reed',
    ambience: 'sea',
  },
  london: {
    tempo: 184,
    root: 349.23,
    scale: [0, 2, 4, 5, 7, 9, 11],
    melody: '4.2.0.2. 3.1..... 5.3.1.3. 4.2..... 4.5.6.7. 5.3..... 4.3.2.1. 0.......',
    bass: '0 5 1 4 1 4 0 0 0 2 3 1 4 4 0 0',
    voice: 'bell',
    ambience: 'rain',
  },
  tokyo: {
    tempo: 176,
    root: 293.66,
    scale: [0, 2, 3, 7, 8],
    melody: '0...2.3. 4..3.... 2...3.2. 0....... 5...4.3. 4..2.... 3...2.1. 0.......',
    bass: '0 0 3 3 2 2 0 0 4 4 3 3 1 1 0 0',
    voice: 'bell',
    ambience: 'crickets',
  },
};
