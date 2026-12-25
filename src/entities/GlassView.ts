import Phaser from 'phaser';
import { balance } from '../config/balance';
import { colours } from '../config/look';
import type { Glass } from '../core/pour';
import { GLASS_HEIGHT } from '../scenes/layout';

const TOP_HALF = 66;
const BOTTOM_HALF = 48;
const WAVE_POINTS = 14;

/** Half the inside width of the glass at a level. */
const halfWidth = (level: number) => BOTTOM_HALF + (TOP_HALF - BOTTOM_HALF) * level;
export const levelToY = (level: number) => -level * GLASS_HEIGHT;

/** One tapered glass. Its origin is the middle of its base. */
export class GlassView extends Phaser.GameObjects.Container {
  private readonly tea: Phaser.GameObjects.Graphics;
  private readonly front: Phaser.GameObjects.Graphics;
  private ripple = 0;
  private foam = 0;

  constructor(scene: Phaser.Scene) {
    super(scene);
    const back = scene.add.graphics();
    back.fillStyle(colours.glass, 0.16).fillPoints(this.outline(), true);
    this.tea = scene.add.graphics();
    this.front = scene.add.graphics();
    this.add([back, this.tea, this.front]);
    scene.add.existing(this);
  }

  reset(): void {
    this.ripple = 0;
    this.foam = 0;
  }

  draw(glass: Glass, pouring: boolean, time: number, delta: number): void {
    const settle = Math.min(1, delta / 1000 * 5);
    this.ripple += ((pouring ? 1 : 0) - this.ripple) * settle;
    this.foam = pouring ? Math.min(1, this.foam + delta / 900) : this.foam;
    this.drawTea(glass.level, time);
    this.drawFront(glass, time);
  }

  private outline(): Phaser.Math.Vector2[] {
    return [
      new Phaser.Math.Vector2(-TOP_HALF, -GLASS_HEIGHT),
      new Phaser.Math.Vector2(-BOTTOM_HALF, 0),
      new Phaser.Math.Vector2(BOTTOM_HALF, 0),
      new Phaser.Math.Vector2(TOP_HALF, -GLASS_HEIGHT),
    ];
  }

  private drawTea(level: number, time: number): void {
    const g = this.tea.clear();
    if (level <= 0) return;
    const y = levelToY(level);
    const half = halfWidth(level);
    const surface: Phaser.Math.Vector2[] = [];
    for (let i = 0; i <= WAVE_POINTS; i++) {
      const across = i / WAVE_POINTS;
      // The waves cancel out around the true level, so the reading stays honest.
      const wave = Math.sin(across * 9 + time / 55) * 3 + Math.sin(across * 17 - time / 38) * 1.5;
      surface.push(new Phaser.Math.Vector2(-half + across * half * 2, y + wave * this.ripple));
    }
    const base = [new Phaser.Math.Vector2(BOTTOM_HALF, 0), new Phaser.Math.Vector2(-BOTTOM_HALF, 0)];
    g.fillStyle(colours.tea).fillPoints([...surface, ...base], true);
    // A lighter side gives the tea some body.
    g.fillStyle(colours.teaLight, 0.55).fillPoints(
      [
        new Phaser.Math.Vector2(-half + 10, y + 8),
        new Phaser.Math.Vector2(-half + 28, y + 8),
        new Phaser.Math.Vector2(-BOTTOM_HALF + 24, -5),
        new Phaser.Math.Vector2(-BOTTOM_HALF + 9, -5),
      ],
      true,
    );
    const foam = Math.min(4 + this.foam * 8, level * GLASS_HEIGHT);
    const under = surface.map((p) => new Phaser.Math.Vector2(p.x, p.y + foam)).reverse();
    g.fillStyle(colours.foam).fillPoints([...surface, ...under], true);
  }

  private drawFront(glass: Glass, time: number): void {
    const g = this.front.clear();
    g.lineStyle(5, colours.glass, 0.75);
    g.strokePoints(this.outline(), false);
    g.fillStyle(colours.glass, 0.3).fillRoundedRect(TOP_HALF - 24, -GLASS_HEIGHT + 24, 7, 120, 3);

    // The line grows and turns gold inside the Perfect zone: size as well as colour.
    const near = Math.abs(glass.level - glass.target) <= balance.pour.perfectZone && !glass.toppedUp;
    const y = levelToY(glass.target);
    const half = halfWidth(glass.target);
    const thick = near ? 11 + Math.sin(time / 40) * 2 : 6;
    const reach = half + (near ? 12 : 6);
    const colour = near ? colours.gold : colours.light;
    g.fillStyle(colours.ink, 0.55).fillRect(-reach - 2, y - thick / 2 - 2, reach * 2 + 4, thick + 4);
    g.fillStyle(colour).fillRect(-reach, y - thick / 2, reach * 2, thick);
    for (const side of [-1, 1]) {
      const tip = side * reach;
      g.fillStyle(colour).fillTriangle(tip, y, tip + side * 18, y - 13, tip + side * 18, y + 13);
    }
  }
}
