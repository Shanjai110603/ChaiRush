/** The smallest game area. The scale manager grows one side to match the screen. */
export const BASE_WIDTH = 720;
export const BASE_HEIGHT = 1000;

/** Measurements inside the train pictures, from the roof down. See assets-src/art/places.mjs. */
export const TRAIN = { windowTop: 44, sill: 284, rail: 393 };
/** From the window sill down to the base of a glass held out of it. */
const REACH = 232;

export interface Layout {
  width: number;
  height: number;
  trainTop: number;
  sill: number;
  rail: number;
  /** Where the kettle pours, or the tray rises. */
  spoutX: number;
  spoutY: number;
  glassBase: number;
  counterTop: number;
}

/** `mirrored` is the evening, when the train comes back the other way. */
export function computeLayout(width: number, height: number, mirrored: boolean): Layout {
  // Tall screens keep free space at the bottom, where the thumb rests.
  const counterTop = height - 265 - (height - BASE_HEIGHT) * 0.25;
  const trainTop = counterTop - 625;
  const sill = trainTop + TRAIN.sill;
  const glassBase = sill + REACH;
  // Off to one side, to leave room to see who is coming.
  const side = Math.max(200, width / 2 - 260);
  return {
    width,
    height,
    trainTop,
    sill,
    rail: trainTop + TRAIN.rail,
    spoutX: mirrored ? width - side : side,
    spoutY: glassBase - 212,
    glassBase,
    counterTop,
  };
}
