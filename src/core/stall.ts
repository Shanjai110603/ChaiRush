import type { Progress } from './progress';

/** Glasses that must have come home before the stall grows: lights, flowers, a tea house. */
const stages: readonly number[] = [0, 25, 80, 150];

/** How far the stall has grown, from 0 (a cart) to 3 (a tea house). */
export function stallStage({ homecomings }: Progress): number {
  return stages.filter((needed) => homecomings >= needed).length - 1;
}
