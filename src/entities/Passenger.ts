import Phaser from 'phaser';
import { colours } from '../config/look';

export type Mood = 'waiting' | 'happy' | 'calm' | 'meh' | 'shocked';

/** Grey-box passenger: a head and shoulders with a readable face. Origin at the window sill. */
export class Passenger extends Phaser.GameObjects.Container {
  private readonly face: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene) {
    super(scene);
    const body = scene.add.graphics();
    body.fillStyle(colours.kettleShade).fillRoundedRect(-78, -62, 156, 80, 36);
    body.fillStyle(colours.skin).fillCircle(0, -112, 62);
    this.face = scene.add.graphics({ lineJoin: 'round' });
    this.add([body, this.face]);
    this.setMood('waiting');
    scene.add.existing(this);
  }

  setMood(mood: Mood): void {
    const g = this.face.clear();
    g.fillStyle(colours.ink).lineStyle(6, colours.ink);
    for (const x of [-22, 22]) {
      if (mood === 'happy') {
        g.beginPath().arc(x, -114, 10, Math.PI, Math.PI * 2).strokePath();
      } else {
        g.fillCircle(x, -118, mood === 'shocked' ? 10 : 6);
      }
    }
    if (mood === 'happy') {
      g.slice(0, -98, 24, 0, Math.PI).fillPath();
    } else if (mood === 'shocked') {
      g.fillEllipse(0, -86, 20, 28);
    } else if (mood === 'meh') {
      g.lineBetween(-14, -82, 14, -90);
    } else {
      const depth = mood === 'calm' ? 0.2 : 0.32;
      g.beginPath().arc(0, -104, 20, Math.PI * depth, Math.PI * (1 - depth)).strokePath();
    }
  }
}
