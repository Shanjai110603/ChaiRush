import Phaser from 'phaser';
import { colours } from '../config/look';

const FALL_SPEED = 2600;

/** The kettle and its stream. Its origin is the tip of the spout. */
export class Kettle extends Phaser.GameObjects.Container {
  private readonly pot: Phaser.GameObjects.Graphics;
  private readonly stream: Phaser.GameObjects.Graphics;
  /** Distance fallen by the front and the tail of the stream. */
  private head = 0;
  private tail = 0;
  private streamX = 0;
  private golden = false;

  constructor(scene: Phaser.Scene) {
    super(scene);
    // The stream stays upright and in place while the kettle tilts or leaves.
    this.stream = scene.add.graphics();
    this.pot = scene.add.graphics();
    this.drawBody();
    this.add(this.pot);
    scene.add.existing(this);
  }

  setGolden(golden: boolean): void {
    if (golden === this.golden) return;
    this.golden = golden;
    this.drawBody();
  }

  setLayers(depth: number): void {
    this.stream.setDepth(depth);
    this.setDepth(depth + 1);
  }

  move(x: number, y: number, pouring: boolean, delta: number): void {
    const ease = 1 - Math.exp(-delta / 45);
    this.pot.rotation += ((pouring ? -0.3 : 0) - this.pot.rotation) * ease;
    this.setPosition(x, y);
  }

  /** Draws the falling tea down to `surfaceY`. */
  pour(pouring: boolean, surfaceY: number, time: number, delta: number): void {
    const fall = (delta / 1000) * FALL_SPEED;
    const length = Math.max(0, surfaceY - this.y);
    if (pouring) {
      if (this.tail > 0) this.head = 0;
      this.tail = 0;
      this.streamX = this.x;
      this.head = Math.min(length, this.head + fall);
    } else if (this.head > 0) {
      this.tail += fall;
      this.head = Math.min(length, this.head + fall);
      if (this.tail >= this.head) this.head = this.tail = 0;
    }
    const g = this.stream.clear();
    if (this.head <= this.tail) return;
    const left: Phaser.Math.Vector2[] = [];
    const right: Phaser.Math.Vector2[] = [];
    for (let i = 0; i <= 10; i++) {
      const down = this.tail + ((this.head - this.tail) * i) / 10;
      const share = down / Math.max(1, length);
      const sway = Math.sin(down / 26 - time / 45) * 1.8 * share;
      const half = 9 - share * 3 + Math.sin(down / 15 - time / 30);
      left.push(new Phaser.Math.Vector2(this.streamX + sway - half, this.y + down));
      right.push(new Phaser.Math.Vector2(this.streamX + sway + half, this.y + down));
    }
    g.fillStyle(this.golden ? colours.goldTea : colours.tea).fillPoints([...left, ...right.reverse()], true);
    const shine = left.map((p) => new Phaser.Math.Vector2(p.x + 3, p.y));
    const shineEnd = left.map((p) => new Phaser.Math.Vector2(p.x + 7, p.y)).reverse();
    g.fillStyle(this.golden ? colours.goldTeaLight : colours.teaLight).fillPoints([...shine, ...shineEnd], true);
  }

  private drawBody(): void {
    const g = this.pot.clear();
    const metal = this.golden ? colours.gold : colours.kettle;
    const shade = this.golden ? colours.goldTea : colours.kettleShade;
    const p = (x: number, y: number) => new Phaser.Math.Vector2(x, y);
    g.lineStyle(11, colours.ink).beginPath();
    g.arc(68, -66, 40, Math.PI * 1.08, Math.PI * 1.92).strokePath();
    g.fillStyle(shade).fillPoints([p(-9, -8), p(9, 2), p(52, -8), p(44, -44)], true);
    g.fillStyle(metal).fillEllipse(70, -36, 88, 74);
    g.fillStyle(shade).fillEllipse(70, -66, 50, 14);
    g.fillStyle(colours.ink).fillCircle(70, -76, 7);
    g.fillStyle(colours.glass, 0.4).fillEllipse(54, -46, 18, 26);
  }
}
