import Phaser from 'phaser';
import { colours } from '../config/look';
import type { Drink } from '../config/stations';
import type { Glass } from '../core/pour';
import { glassSizes, type GlassSize } from '../config/passengers';

const TOP_HALF = 66;
const BOTTOM_HALF = 48;
const WAVE_POINTS = 14;

/** Golden chai jumps to its line. The drawing catches up at this many levels per second. */
const CATCH_UP = 4;

/** Half the inside width of the glass at a level. */
const halfWidth = (level: number) => BOTTOM_HALF + (TOP_HALF - BOTTOM_HALF) * level;
export const levelToY = (size: GlassSize, level: number) => -level * glassSizes[size].height;

/** One tapered glass. Its origin is the middle of its base. */
export class GlassView extends Phaser.GameObjects.Container {
  private readonly tea: Phaser.GameObjects.Graphics;
  private readonly front: Phaser.GameObjects.Graphics;
  private readonly back: Phaser.GameObjects.Graphics;
  private size: GlassSize = 'medium';
  private perfectZone = 0;
  private shown = 0;
  private ripple = 0;
  private foam = 0;

  constructor(
    scene: Phaser.Scene,
    private readonly drink: Drink,
  ) {
    super(scene);
    this.back = scene.add.graphics();
    this.tea = scene.add.graphics();
    this.front = scene.add.graphics();
    this.add([this.back, this.tea, this.front]);
    scene.add.existing(this);
  }

  reset(size: GlassSize, perfectZone: number): void {
    this.size = size;
    this.perfectZone = perfectZone;
    this.back.clear().fillStyle(colours.glass, 0.42).fillPoints(this.outline(), true);
    this.shown = 0;
    this.ripple = 0;
    this.foam = 0;
  }

  draw(glass: Glass, pouring: boolean, time: number, delta: number): void {
    const settle = Math.min(1, (delta / 1000) * 5);
    this.ripple += ((pouring ? 1 : 0) - this.ripple) * settle;
    this.foam = pouring ? Math.min(1, this.foam + delta / 900) : this.foam;
    this.shown = Math.min(glass.level, this.shown + (delta / 1000) * CATCH_UP);
    this.drawTea(this.shown, glass.golden, time);
    this.drawFront(glass, time);
  }

  private outline(): Phaser.Math.Vector2[] {
    const top = levelToY(this.size, 1);
    return [
      new Phaser.Math.Vector2(-TOP_HALF, top),
      new Phaser.Math.Vector2(-BOTTOM_HALF, 0),
      new Phaser.Math.Vector2(BOTTOM_HALF, 0),
      new Phaser.Math.Vector2(TOP_HALF, top),
    ];
  }

  private drawTea(level: number, golden: boolean, time: number): void {
    const g = this.tea.clear();
    if (level <= 0) return;
    const y = levelToY(this.size, level);
    const half = halfWidth(level);
    const surface: Phaser.Math.Vector2[] = [];
    for (let i = 0; i <= WAVE_POINTS; i++) {
      const across = i / WAVE_POINTS;
      // The waves cancel out around the true level, so the reading stays honest.
      const wave = Math.sin(across * 9 + time / 55) * 3 + Math.sin(across * 17 - time / 38) * 1.5;
      surface.push(new Phaser.Math.Vector2(-half + across * half * 2, y + wave * this.ripple));
    }
    const base = [new Phaser.Math.Vector2(BOTTOM_HALF, 0), new Phaser.Math.Vector2(-BOTTOM_HALF, 0)];
    g.fillStyle(golden ? colours.goldTea : this.drink.colour).fillPoints([...surface, ...base], true);
    // A lighter side gives the tea some body.
    g.fillStyle(golden ? colours.goldTeaLight : this.drink.light, 0.55).fillPoints(
      [
        new Phaser.Math.Vector2(-half + 10, y + 8),
        new Phaser.Math.Vector2(-half + 28, y + 8),
        new Phaser.Math.Vector2(-BOTTOM_HALF + 24, -5),
        new Phaser.Math.Vector2(-BOTTOM_HALF + 9, -5),
      ],
      true,
    );
    const foam = Math.min(4 + this.foam * 8, -y);
    const under = surface.map((p) => new Phaser.Math.Vector2(p.x, p.y + foam)).reverse();
    g.fillStyle(golden ? colours.goldFoam : this.drink.foam).fillPoints([...surface, ...under], true);
  }

  private drawFront(glass: Glass, time: number): void {
    const g = this.front.clear();
    g.lineStyle(6, colours.ink);
    g.strokePoints(this.outline(), false);
    g.fillStyle(colours.glass, 0.7).fillRoundedRect(TOP_HALF - 24, levelToY(this.size, 1) + 20, 7, 90, 3);

    // The line grows and turns gold inside the Perfect zone: size as well as colour.
    const near =
      glass.golden || (Math.abs(glass.level - glass.target) <= this.perfectZone && !glass.toppedUp);
    const y = levelToY(this.size, glass.target);
    if (!glass.toppedUp) this.drawZone(g, glass.target, near);
    const half = halfWidth(glass.target);
    const thick = near ? 9 + Math.sin(time / 40) * 2 : 5;
    const reach = half + (near ? 12 : 6);
    const colour = near ? colours.gold : colours.light;
    g.fillStyle(colours.ink).fillRect(-reach - 2, y - thick / 2 - 2, reach * 2 + 4, thick + 4);
    g.fillStyle(colour).fillRect(-reach, y - thick / 2, reach * 2, thick);
    for (const side of [-1, 1]) {
      const tip = side * reach;
      g.fillStyle(colours.ink).fillTriangle(tip - side * 6, y, tip + side * 22, y - 19, tip + side * 22, y + 19);
      g.fillStyle(colour).fillTriangle(tip, y, tip + side * 18, y - 13, tip + side * 18, y + 13);
    }
  }

  /** The strip where letting go is Perfect. */
  private drawZone(g: Phaser.GameObjects.Graphics, target: number, near: boolean): void {
    const low = target - this.perfectZone;
    const high = target + this.perfectZone;
    const strip = [
      new Phaser.Math.Vector2(-halfWidth(low), levelToY(this.size, low)),
      new Phaser.Math.Vector2(-halfWidth(high), levelToY(this.size, high)),
      new Phaser.Math.Vector2(halfWidth(high), levelToY(this.size, high)),
      new Phaser.Math.Vector2(halfWidth(low), levelToY(this.size, low)),
    ];
    g.fillStyle(colours.gold, near ? 0.75 : 0.5).fillPoints(strip, true);
  }
}
