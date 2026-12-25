import { balance } from '../config/balance';
import { glassSizes } from '../config/passengers';

/** The smallest game area. The scale manager grows one side to match the screen. */
export const BASE_WIDTH = 720;
export const BASE_HEIGHT = 1000;
const MAX_COLUMN = 320;

export interface Layout {
  width: number;
  height: number;
  columnWidth: number;
  windowTop: number;
  windowHeight: number;
  windowWidth: number;
  spoutY: number;
  glassBottom: number;
  /** Centre of a column. Takes fractions, for the moving kettle. */
  columnX: (column: number) => number;
  /** The column under a point. The outer columns reach the screen edges. */
  columnAt: (x: number) => number;
}

export function computeLayout(width: number, height: number): Layout {
  const count = balance.window.count;
  const columnWidth = Math.min(width / count, MAX_COLUMN);
  const left = (width - columnWidth * count) / 2;
  // Tall screens keep the free space below the glasses, where the thumb rests.
  const glassBottom = height - 170 - (height - BASE_HEIGHT) * 0.3;
  const glassTop = glassBottom - glassSizes.tall.height;
  const room = glassTop - 200 - 110;
  const windowHeight = Math.min(room, 340);
  return {
    width,
    height,
    columnWidth,
    windowTop: 110 + (room - windowHeight) / 2,
    windowHeight,
    windowWidth: columnWidth - 36,
    spoutY: glassTop - 40,
    glassBottom,
    columnX: (column) => left + columnWidth * (column + 0.5),
    columnAt: (x) => Math.max(0, Math.min(count - 1, Math.floor((x - left) / columnWidth))),
  };
}
