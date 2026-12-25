import { balance } from '../config/balance';

export interface Glass {
  readonly target: number;
  level: number;
  /** Set once the player let go too early. The best result is then Good. */
  toppedUp: boolean;
}

/** `random` returns a number from 0 up to 1, like Math.random. */
export function newGlass(random: () => number): Glass {
  const { targetMin, targetMax } = balance.pour;
  return { target: targetMin + random() * (targetMax - targetMin), level: 0, toppedUp: false };
}

/** Adds tea for one step and stops at the brim. */
export function pourInto(glass: Glass, seconds: number): void {
  glass.level = Math.min(1, glass.level + seconds * balance.pour.fillRate);
}
