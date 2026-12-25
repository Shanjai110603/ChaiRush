import { balance } from '../config/balance';
import { glassSizes } from '../config/passengers';

/** The smallest game area. The scale manager grows one side to match the screen. */
export const BASE_WIDTH = 720;
export const BASE_HEIGHT = 1000;

const COLUMN = 240;
/** Measurements inside the train pictures, from the roof down. See assets-src/art/places.mjs. */
export const TRAIN = { width: 800, windowTop: 44, sill: 284, rail: 393 };

export interface Layout {
  width: number;
  height: number;
  trainTop: number;
  windowTop: number;
  sill: number;
  rail: number;
  spoutY: number;
  glassBottom: number;
  /** Centre of a column. Takes fractions, for the moving kettle. */
  columnX: (column: number) => number;
  /** The column under a point. The outer columns reach the screen edges. */
  columnAt: (x: number) => number;
}

export function computeLayout(width: number, height: number): Layout {
  const count = balance.window.count;
  const left = (width - COLUMN * count) / 2;
  // Tall screens keep free space below the glasses, where the thumb rests, and above for the view.
  const glassBottom = height - 170 - (height - BASE_HEIGHT) * 0.3;
  const glassTop = glassBottom - glassSizes.tall.height;
  const trainTop = glassTop - 470;
  return {
    width,
    height,
    trainTop,
    windowTop: trainTop + TRAIN.windowTop,
    sill: trainTop + TRAIN.sill,
    rail: trainTop + TRAIN.rail,
    spoutY: glassTop - 40,
    glassBottom,
    columnX: (column) => left + COLUMN * (column + 0.5),
    columnAt: (x) => Math.max(0, Math.min(count - 1, Math.floor((x - left) / COLUMN))),
  };
}
