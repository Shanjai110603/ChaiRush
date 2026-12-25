import Phaser from 'phaser';
import { ART_SCALE, colours } from '../config/look';

const FALL_SPEED = 2600;

/** The kettle and its ribbon of tea. Its origin is the tip of the spout. */
export class Kettle extends Phaser.GameObjects.Container {
  private readonly pot: Phaser.GameObjects.Image;
  private readonly stream: Phaser.GameObjects.Graphics;
  /** Distance fallen by the front and the tail of the ribbon. */
  private head = 0;
  private tail = 0;
  private golden = false;

  constructor(scene: Phaser.Scene) {
    super(scene);
    // The ribbon stays upright while the kettle tilts.
    this.stream = scene.add.graphics();
    this.pot = scene.add.image(0, 0, 'kettle').setOrigin(20 / 146, 128 / 142).setScale(0.86 / ART_SCALE);
    this.add(this.pot);
    scene.add.existing(this);
  }

  setGolden(golden: boolean): void {
    if (golden === this.golden) return;
    this.golden = golden;
    this.pot.setTexture(golden ? 'kettle-gold' : 'kettle').setOrigin(20 / 146, 128 / 142);
  }

  setLayers(depth: number): void {
    this.stream.setDepth(depth);
    this.setDepth(depth + 1);
  }

  /** `tilting` tips the pot, a moment before the tea falls. `lean` bends the ribbon the way the train moves. */
  pour(pouring: boolean, tilting: boolean, surfaceY: number, lean: number, time: number, delta: number): void {
    const ease = 1 - Math.exp(-delta / 38);
    this.pot.rotation += ((pouring ? -0.32 : tilting ? -0.2 : 0.06) - this.pot.rotation) * ease;
    const fall = (delta / 1000) * FALL_SPEED;
    const length = Math.max(0, surfaceY - this.y);
    if (pouring) {
      if (this.tail > 0) this.head = 0;
      this.tail = 0;
      this.head = Math.min(length, this.head + fall);
    } else if (this.head > 0) {
      this.tail += fall;
      this.head = Math.min(Math.max(length, this.tail), this.head + fall);
      if (this.tail >= this.head) this.head = this.tail = 0;
    }
    const g = this.stream.clear();
    if (this.head <= this.tail) return;
    const left: Phaser.Math.Vector2[] = [];
    const right: Phaser.Math.Vector2[] = [];
    for (let i = 0; i <= 10; i++) {
      const down = this.tail + ((this.head - this.tail) * i) / 10;
      const share = down / Math.max(1, length);
      const sway = Math.sin(down / 26 - time / 45) * 1.8 * share + lean * share * share;
      const wide = 8.5 - share * 3 + Math.sin(down / 15 - time / 30);
      left.push(new Phaser.Math.Vector2(this.x + sway - wide, this.y + down));
      right.push(new Phaser.Math.Vector2(this.x + sway + wide, this.y + down));
    }
    const shifted = (by: number) => left.map((p) => new Phaser.Math.Vector2(p.x + by, p.y));
    g.fillStyle(this.golden ? colours.goldTea : 0xb8692e).fillPoints([...left, ...right.reverse()], true);
    g.fillStyle(this.golden ? colours.goldTeaLight : 0xd99a5a).fillPoints([...shifted(3), ...shifted(7).reverse()], true);
  }
}
