import type Phaser from 'phaser';
import { colours, css, FONT } from '../config/look';

type Text = Phaser.GameObjects.Text;

/** Text over the scene: light on a dark outline, so it reads on anything. */
export function label(scene: Phaser.Scene, x: number, y: number, text: string, size: number, colour: number = colours.light): Text {
  return scene.add
    .text(x, y, text, { fontFamily: FONT, fontSize: size, fontStyle: '700', color: css(colour), padding: { x: 4, y: 6 } })
    .setStroke(css(colours.ink), Math.max(6, size / 6))
    .setOrigin(0.5);
}

/** Text on a panel: dark, no outline. Wraps when given a width. */
export function ink(scene: Phaser.Scene, x: number, y: number, text: string, size: number, wrap?: number): Text {
  return scene.add
    .text(x, y, text, {
      fontFamily: FONT,
      fontSize: size,
      fontStyle: '600',
      color: css(colours.ink),
      align: 'center',
      padding: { x: 4, y: 6 },
      ...(wrap ? { wordWrap: { width: wrap } } : {}),
    })
    .setOrigin(0.5);
}

/** Shrinks a text that is too wide. Translations vary a lot in length. */
export function fit(text: Text, width: number): Text {
  return text.setScale(Math.min(1, width / text.width));
}
