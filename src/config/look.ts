/** Grey-box palette. Only the tea has real colour in Phase 1, so the pour carries the test. */
export const colours = {
  sky: 0x6b717a,
  train: 0x555a62,
  trainTrim: 0x474b52,
  windowBack: 0x8b919a,
  counter: 0x3b3f46,
  counterTop: 0x7b818a,
  ink: 0x24272c,
  light: 0xf4f1ea,
  skin: 0xd5d8dc,
  kettle: 0xb9bec5,
  kettleShade: 0x959ba4,
  glass: 0xffffff,
  tea: 0xb8692e,
  teaLight: 0xd08a4a,
  foam: 0xf0d3a4,
  gold: 0xffd35c,
  goldTea: 0xf2a51f,
  goldTeaLight: 0xffd97a,
  bad: 0xffb0a0,
  green: 0x6fd08c,
  amber: 0xffc04d,
  red: 0xff6b5e,
} as const;

export const FONT = '"Baloo 2", system-ui, sans-serif';

/** Turns a colour number into the form text styles need. */
export function css(colour: number): string {
  return `#${colour.toString(16).padStart(6, '0')}`;
}
