import Phaser from 'phaser';
import { colours } from '../config/look';
import { sounds } from '../services/audio';
import { fit, ink, label } from './label';

export interface ButtonOptions {
  width: number;
  height: number;
  text?: string;
  /** Name of a picture. */
  icon?: string;
  textSize?: number;
  colour?: 'red' | 'green' | 'plain' | 'faded';
  onPress: () => void;
}

const FACES = {
  red: [colours.button, colours.buttonShade],
  green: [colours.green, colours.greenShade],
  plain: [colours.panel, colours.panelShade],
  faded: [0xd8c8b0, colours.faded],
} as const;

/** A chunky button. Acts when the finger lifts, which is also when phones allow sound to start. */
export class Button extends Phaser.GameObjects.Container {
  constructor(scene: Phaser.Scene, x: number, y: number, options: ButtonOptions) {
    super(scene, x, y);
    const { width, height, text, icon, textSize = height * 0.44, colour = 'red', onPress } = options;
    const [face, shade] = FACES[colour];
    const radius = Math.min(30, height / 2);
    const g = scene.add.graphics();
    g.fillStyle(colours.ink).fillRoundedRect(-width / 2 - 5, -height / 2 - 5, width + 10, height + 10, radius + 5);
    g.fillStyle(shade).fillRoundedRect(-width / 2, -height / 2, width, height, radius);
    g.fillStyle(face).fillRoundedRect(-width / 2, -height / 2, width, height - 9, radius);
    g.fillStyle(0xffffff, 0.25).fillRoundedRect(-width / 2 + 16, -height / 2 + 7, width - 32, 7, 3);
    this.add(g);
    const iconSize = icon ? height * 0.82 : 0;
    if (icon) {
      const picture = scene.add.image(text ? -width / 2 + iconSize / 2 + 12 : 0, -4, icon);
      this.add(picture.setScale((iconSize * (icon === 'coin' ? 0.66 : 1)) / picture.width));
    }
    if (text) {
      // Dark on pale buttons, outlined on bright ones.
      const write = colour === 'plain' ? ink : label;
      const words = write(scene, icon ? iconSize / 2 : 0, -5, text, textSize);
      this.add(fit(words, width - 40 - iconSize));
    }
    this.setSize(width, height).setInteractive({ useHandCursor: true });
    this.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => this.setScale(0.96));
    this.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, () => this.setScale(1));
    this.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => {
      this.setScale(1);
      sounds.unlock();
      sounds.tap();
      onPress();
    });
    scene.add.existing(this);
  }
}

/** The mute switch. Shown on every screen. */
export class MuteButton extends Phaser.GameObjects.Container {
  private readonly icon: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y);
    this.icon = scene.add.graphics();
    this.add(this.icon);
    this.setSize(92, 92).setInteractive({ useHandCursor: true });
    this.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => {
      sounds.unlock();
      sounds.setMuted(!sounds.muted);
      this.draw();
    });
    this.draw();
    scene.add.existing(this);
  }

  private draw(): void {
    const g = this.icon.clear();
    g.fillStyle(colours.ink).fillCircle(0, 0, 38);
    g.fillStyle(sounds.muted ? colours.faded : colours.panel).fillCircle(0, 0, 33);
    g.fillStyle(colours.ink).fillRect(-20, -8, 12, 16).fillTriangle(-16, 0, 2, -18, 2, 18);
    g.lineStyle(5, colours.ink);
    if (sounds.muted) {
      g.lineBetween(8, -8, 22, 8).lineBetween(22, -8, 8, 8);
    } else {
      g.beginPath().arc(3, 0, 10, -0.9, 0.9).strokePath();
      g.beginPath().arc(3, 0, 19, -0.9, 0.9).strokePath();
    }
  }
}
