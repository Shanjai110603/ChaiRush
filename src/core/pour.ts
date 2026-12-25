import { balance } from '../config/balance';
import { glassSizes, type GlassSize } from '../config/passengers';

export interface Glass {
  readonly size: GlassSize;
  readonly target: number;
  level: number;
  /** Set once the player let go too early. The best result is then Good. */
  toppedUp: boolean;
  /** Poured during Rush: it always lands on the line, even if Rush ends midway. */
  golden: boolean;
}

/** `random` returns a number from 0 up to 1, like Math.random. */
export function newGlass(size: GlassSize, random: () => number): Glass {
  const { targetMin, targetMax } = balance.pour;
  return glassWithTarget(size, targetMin + random() * (targetMax - targetMin));
}

export function glassWithTarget(size: GlassSize, target: number): Glass {
  return { size, target, level: 0, toppedUp: false, golden: false };
}

/** Adds tea for one step. Stops at the brim, or at the line for golden chai. */
export function pourInto(glass: Glass, seconds: number, speed = 1): void {
  const rate = balance.pour.fillRate * glassSizes[glass.size].rate * (glass.golden ? balance.rush.pourSpeed : 1);
  glass.level = Math.min(glass.golden ? glass.target : 1, glass.level + seconds * speed * rate);
}
