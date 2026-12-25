import Phaser from 'phaser';
import { ART_SCALE, colours } from '../config/look';
import type { PassengerType } from '../config/passengers';

export type Mood = 'waiting' | 'worried' | 'cross' | 'happy' | 'calm' | 'meh' | 'shocked' | 'sad';
export type Guest = PassengerType | 'monkey';

const HEAD_Y = -112;

/** Someone at a window: a figure with a face laid over it. Origin at the window sill. */
export class PassengerView extends Phaser.GameObjects.Container {
  private readonly glow: Phaser.GameObjects.Graphics;
  private readonly figure: Phaser.GameObjects.Image;
  private readonly face: Phaser.GameObjects.Image;
  private guest: Guest = 'regular';

  constructor(scene: Phaser.Scene) {
    super(scene);
    this.glow = scene.add.graphics();
    for (const [radius, alpha] of [
      [104, 0.16],
      [90, 0.22],
      [78, 0.34],
    ] as const) {
      this.glow.fillStyle(colours.gold, alpha).fillCircle(0, HEAD_Y, radius);
    }
    // The pictures share one frame, 222 above the sill and 22 below.
    const picture = (key: string) => scene.add.image(0, 0, key).setOrigin(0.5, 222 / 244).setScale(1 / ART_SCALE);
    this.figure = picture('person-grandmother');
    this.face = picture('face-waiting');
    this.add([this.glow, this.figure, this.face]);
    scene.add.existing(this);
  }

  /** `look` names the picture for a regular. */
  become(guest: Guest, look: string): void {
    this.guest = guest;
    this.glow.setVisible(guest === 'traveller');
    this.face.setVisible(guest !== 'monkey');
    this.figure.setTexture(guest === 'monkey' ? 'monkey' : `person-${guest === 'regular' ? look : guest}`);
    this.setMood('waiting');
  }

  setMood(mood: Mood): void {
    // The student dozes until the tea arrives or patience runs low.
    this.face.setTexture(this.guest === 'student' && mood === 'waiting' ? 'face-asleep' : `face-${mood}`);
  }

  /** Small movements that keep a waiting passenger alive. */
  idle(time: number, column: number): void {
    const hurry = this.guest === 'hurried' || this.guest === 'monkey' ? 3 : 1;
    this.rotation = Math.sin((time / 700) * hurry + column * 2) * 0.025;
    if (this.guest === 'traveller') this.glow.setAlpha(0.75 + Math.sin(time / 400) * 0.25);
  }
}
