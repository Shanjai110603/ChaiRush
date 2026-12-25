import Phaser from 'phaser';
import { colours } from '../config/look';
import type { PassengerType } from '../config/passengers';

export type Mood = 'waiting' | 'worried' | 'cross' | 'happy' | 'calm' | 'meh' | 'shocked' | 'sad';

const HEAD_Y = -112;

/** Grey-box passenger: a readable face, and one clear item per type. Origin at the window sill. */
export class PassengerView extends Phaser.GameObjects.Container {
  private readonly glow: Phaser.GameObjects.Graphics;
  private readonly figure: Phaser.GameObjects.Graphics;
  private readonly face: Phaser.GameObjects.Graphics;
  private readonly extras: Phaser.GameObjects.Graphics;
  private kind: PassengerType = 'regular';
  private mood: Mood | null = null;

  constructor(scene: Phaser.Scene) {
    super(scene);
    this.glow = scene.add.graphics();
    this.figure = scene.add.graphics();
    this.face = scene.add.graphics({ lineJoin: 'round' });
    this.extras = scene.add.graphics({ lineJoin: 'round' });
    this.add([this.glow, this.figure, this.face, this.extras]);
    scene.add.existing(this);
  }

  become(kind: PassengerType, look: number): void {
    this.kind = kind;
    this.glow.clear();
    const g = this.figure.clear();
    this.extras.clear();
    g.fillStyle(colours.kettleShade).fillRoundedRect(-78, -62, 156, 80, 36);
    switch (kind) {
      case 'regular':
        this.drawRegular(look);
        break;
      case 'grandmother':
        this.drawGrandmother();
        break;
      case 'student':
        this.drawStudent();
        break;
      case 'hurried':
        this.drawHurried();
        break;
      case 'traveller':
        this.drawTraveller();
        break;
    }
    this.mood = null;
    this.setMood('waiting');
  }

  setMood(mood: Mood): void {
    if (mood === this.mood) return;
    this.mood = mood;
    const g = this.face.clear();
    g.fillStyle(colours.ink).lineStyle(6, colours.ink);
    this.drawEyes(g, mood);
    this.drawMouth(g, mood);
  }

  /** Small movements that keep a waiting passenger alive. */
  idle(time: number, column: number): void {
    const hurry = this.kind === 'hurried' ? 3 : 1;
    this.rotation = Math.sin((time / 700) * hurry + column * 2) * 0.025;
    if (this.kind === 'traveller') this.glow.setAlpha(0.75 + Math.sin(time / 400) * 0.25);
  }

  private drawEyes(g: Phaser.GameObjects.Graphics, mood: Mood): void {
    const asleep = this.kind === 'student' && mood === 'waiting';
    for (const x of [-22, 22]) {
      if (mood === 'happy') {
        g.beginPath().arc(x, -114, 10, Math.PI, Math.PI * 2).strokePath();
      } else if (asleep) {
        g.beginPath().arc(x, -122, 10, 0.2, Math.PI - 0.2).strokePath();
      } else {
        g.fillCircle(x, -118, mood === 'shocked' ? 10 : 6);
      }
      const inner = x < 0 ? 1 : -1;
      if (mood === 'cross') g.lineBetween(x - 11 * inner, -138, x + 10 * inner, -130);
      if (mood === 'worried' || mood === 'sad') g.lineBetween(x - 10 * inner, -131, x + 9 * inner, -138);
    }
  }

  private drawMouth(g: Phaser.GameObjects.Graphics, mood: Mood): void {
    switch (mood) {
      case 'happy':
        g.slice(0, -98, 24, 0, Math.PI).fillPath();
        break;
      case 'shocked':
        g.fillEllipse(0, -86, 20, 28);
        break;
      case 'meh':
        g.lineBetween(-14, -82, 14, -90);
        break;
      case 'worried':
        g.lineBetween(-13, -84, 13, -84);
        break;
      case 'cross':
      case 'sad':
        g.beginPath().arc(0, -72, 17, Math.PI * 1.2, Math.PI * 1.8).strokePath();
        break;
      default: {
        const edge = mood === 'calm' ? 0.2 : 0.32;
        g.beginPath().arc(0, -104, 20, Math.PI * edge, Math.PI * (1 - edge)).strokePath();
      }
    }
  }

  private head(colour: number = colours.skin): void {
    this.figure.fillStyle(colour).fillCircle(0, HEAD_Y, 62);
  }

  private drawRegular(look: number): void {
    const g = this.figure;
    const hair = colours.trainTrim;
    if (look === 1) g.fillStyle(hair).fillRoundedRect(-68, -160, 136, 118, 40);
    this.head();
    if (look === 0) g.fillStyle(hair).slice(0, HEAD_Y, 64, Math.PI * 1.12, Math.PI * 1.88).fillPath();
    if (look === 1) g.fillStyle(hair).slice(0, HEAD_Y, 64, Math.PI * 1.1, Math.PI * 1.9).fillPath();
    if (look === 2) {
      g.fillStyle(hair);
      for (const x of [-42, -14, 14, 42]) g.fillCircle(x, -163 + Math.abs(x) / 3, 20);
    }
    if (look === 3) this.extras.fillStyle(hair).fillEllipse(-13, -99, 30, 12).fillEllipse(13, -99, 30, 12);
  }

  private drawGrandmother(): void {
    const g = this.figure;
    g.fillStyle(colours.light).fillCircle(0, -182, 24);
    this.head();
    g.fillStyle(colours.light).slice(0, HEAD_Y, 65, Math.PI * 1.1, Math.PI * 1.9).fillPath();
    this.extras.lineStyle(5, colours.trainTrim).strokeCircle(-22, -117, 18).strokeCircle(22, -117, 18);
    this.extras.lineBetween(-5, -117, 5, -117);
  }

  private drawStudent(): void {
    this.head();
    const g = this.extras;
    g.lineStyle(10, colours.ink).beginPath().arc(0, HEAD_Y, 66, Math.PI * 1.08, Math.PI * 1.92).strokePath();
    g.fillStyle(colours.ink).fillRoundedRect(-76, -132, 22, 42, 8).fillRoundedRect(54, -132, 22, 42, 8);
  }

  private drawHurried(): void {
    this.head();
    const g = this.extras;
    g.fillStyle(colours.trainTrim).fillRect(-46, -182, 92, 34).fillRoundedRect(-68, -154, 136, 12, 6);
    g.fillStyle(colours.light).fillTriangle(-22, -52, 22, -52, 0, -28);
    g.fillStyle(colours.ink).fillTriangle(-10, 6, 10, 6, 0, -44);
    // His watch, held up.
    g.fillStyle(colours.skin).fillRoundedRect(46, -64, 24, 62, 10);
    g.fillStyle(colours.ink).fillCircle(58, -42, 18);
    g.fillStyle(colours.light).fillCircle(58, -42, 13);
    g.lineStyle(4, colours.ink).lineBetween(58, -42, 58, -51).lineBetween(58, -42, 65, -42);
  }

  private drawTraveller(): void {
    for (const [radius, alpha] of [
      [112, 0.12],
      [94, 0.18],
      [78, 0.28],
    ] as const) {
      this.glow.fillStyle(colours.gold, alpha).fillCircle(0, HEAD_Y, radius);
    }
    this.figure.fillStyle(colours.trainTrim).fillRoundedRect(-92, -74, 34, 80, 12).fillRoundedRect(58, -74, 34, 80, 12);
    this.head();
    this.extras.fillStyle(colours.trainTrim).fillEllipse(0, -152, 164, 24);
    this.extras.fillRoundedRect(-42, -192, 84, 42, 18);
    this.extras.fillStyle(colours.gold).fillRect(-42, -164, 84, 8);
  }
}
