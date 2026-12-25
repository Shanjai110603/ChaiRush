import Phaser from 'phaser';

/** Turns `[x, y]` pairs into the vectors Graphics paths expect. */
export function points(...pairs: (readonly [number, number])[]): Phaser.Math.Vector2[] {
  return pairs.map(([x, y]) => new Phaser.Math.Vector2(x, y));
}
