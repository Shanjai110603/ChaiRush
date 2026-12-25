/** Tunes the trains carry, as steps of the five-note scale. The evening answers them backwards. */
export const trainTunes: readonly string[] = [
  '0 2 3 2 0 1 2 0 2 3 4 3 2 1 0',
  '2 3 4 3 2 0 1 2 3 2 1 0 2 1 0',
  '4 3 2 3 4 4 2 3 1 2 0 1 2 1 0',
  '0 0 2 3 4 3 2 4 3 2 0 1 2 1 0',
  '3 2 0 2 3 4 4 3 2 3 1 0 1 2 0',
  '2 0 1 2 4 3 2 1 0 2 3 4 2 1 0',
];

/** Frequency of the lowest note. */
export const ROOT = 293.66;
/** Semitones from an empty to a full glass. */
export const RANGE = 24;

/** Pitch of a pour at a level. At a line it is exactly that line's note. */
export const pitchOf = (level: number): number => ROOT * 2 ** (((level - 0.5) * RANGE) / 12);

export const notesOf = (day: number): number[] => (trainTunes[(day - 1) % trainTunes.length] ?? '0').split(' ').map(Number);
