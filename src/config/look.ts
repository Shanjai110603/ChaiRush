/** Interface colours. Station colours are in stations.ts, and pictures in assets-src/art. */
export const colours = {
  ink: 0x3b2430,
  light: 0xfff8ea,
  panel: 0xfff3dc,
  panelShade: 0xecd3a8,
  wood: 0xb9743e,
  woodLight: 0xdc9a5a,
  glass: 0xffffff,
  gold: 0xffd35c,
  goldTea: 0xf2a51f,
  goldTeaLight: 0xffd97a,
  goldFoam: 0xfff0c2,
  button: 0xd6503f,
  buttonShade: 0xa8382e,
  green: 0x4fb36f,
  greenShade: 0x37854f,
  amber: 0xffb03a,
  red: 0xe8503f,
  bad: 0xffb8a8,
  faded: 0xb8a48c,
  night: 0x141a44,
  rain: 0xdcecf6,
} as const;

export const FONT = '"Baloo 2", "Baloo Thambi 2", "Noto Sans Tamil", "Noto Sans Devanagari", system-ui, sans-serif';

/** Pictures are drawn larger than shown, to stay sharp on dense phone screens. */
export const ART_SCALE = 1.5;

/** Turns a colour number into the form text styles need. */
export function css(colour: number): string {
  return `#${colour.toString(16).padStart(6, '0')}`;
}

export const reducedMotion = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
