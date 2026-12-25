import type Phaser from 'phaser';
import { colours, css, FONT } from '../config/look';

/** Game text: one font, light on a dark outline, so it reads over anything. */
export function label(
  scene: Phaser.Scene,
  x: number,
  y: number,
  text: string,
  size: number,
  colour: number = colours.light,
): Phaser.GameObjects.Text {
  return scene.add
    .text(x, y, text, { fontFamily: FONT, fontSize: size, fontStyle: '700', color: css(colour) })
    .setStroke(css(colours.ink), 8)
    .setOrigin(0.5);
}
