import Phaser from 'phaser';
import type { GlassKind } from '../config/glasses';
import { colours } from '../config/look';
import { looks } from '../config/people';
import type { Rider } from '../core/ride';
import { cupsStart, drawGlass, glassHeight, type GlassLook } from './glass';
import { PassengerView } from './Passenger';

/** Someone at a window: the person inside the train, and the arms and glass in front of it. */
export class RiderView {
  readonly person: PassengerView;
  readonly front: Phaser.GameObjects.Graphics;
  /** The glass in their hands, once they have one. */
  private held: { kind: GlassKind; look: GlassLook } | null = null;
  private shown = '';
  /** How far the glass has come up from the counter, 0 to 1. */
  arrival = 1;

  constructor(
    scene: Phaser.Scene,
    readonly rider: Rider,
    readonly x: number,
    sill: number,
    private readonly evening: boolean,
  ) {
    this.person = new PassengerView(scene).setPosition(x, sill);
    this.person.become(rider.look, rider.role === 'sleeper' ? 'asleep' : 'waiting');
    this.front = scene.add.graphics().setPosition(x, sill);
    if (rider.returning) this.held = { kind: rider.returning.kind, look: { blue: rider.returning.blue ?? false } };
    this.draw();
  }

  /** Gives them a glass, or takes it away. */
  hold(kind: GlassKind | null, look: GlassLook = {}): void {
    this.held = kind === null ? null : { kind, look };
    this.draw();
  }

  /** Drops arms that no longer hold anything. */
  finish(): void {
    this.held = null;
    this.shown = 'done';
    this.front.clear();
  }

  private draw(): void {
    const { rider, held } = this;
    const g = this.front;
    const key = JSON.stringify([held, this.arrival]);
    if (key === this.shown) return;
    this.shown = key;
    g.clear();
    if (rider.role === 'sleeper') return;
    if (this.evening && !rider.returning) {
      this.drawWave();
      return;
    }
    if (rider.role === 'monkey' && !this.evening) {
      this.drawArms(120, 40);
      return;
    }
    const kind = held?.kind ?? rider.wants;
    if (!kind) {
      // Open hands: anything will do.
      this.drawArms(74, 20);
      return;
    }
    const height = glassHeight(kind);
    const base = 232;
    this.drawArms(base - height * 0.55, kind === 'cutting' ? 62 : kind === 'bowl' ? 66 : 48);
    g.save();
    // Riders face the way they came, so the row of cups runs from the first the spout will meet.
    g.translateCanvas(kind === 'cutting' ? cupsStart : 0, base + (1 - this.arrival) * 190);
    drawGlass(g, kind, held ? held.look : { ghost: true });
    g.restore();
    if (rider.returning?.full && held) this.drawSparkle(base - height - 26);
    this.drawFingers(base - height * 0.55, kind === 'cutting' ? 62 : kind === 'bowl' ? 66 : 48);
  }

  private drawArms(y: number, spread: number): void {
    const g = this.front;
    const { skin, sleeve } = looks[this.rider.look];
    for (const side of [-1, 1]) {
      const from = side * 58;
      const to = side * (spread + 6);
      for (const [width, colour] of [
        [30, colours.ink],
        [20, skin],
      ] as const) {
        g.lineStyle(width, colour).lineBetween(from, -6, to, y);
        g.fillStyle(colour).fillCircle(to, y, width / 2);
      }
      g.lineStyle(36, colours.ink).lineBetween(from, -10, from + (to - from) * 0.42, 42);
      g.lineStyle(26, sleeve).lineBetween(from, -10, from + (to - from) * 0.4, 39);
    }
  }

  private drawFingers(y: number, spread: number): void {
    const { skin } = looks[this.rider.look];
    for (const side of [-1, 1]) {
      this.front.fillStyle(colours.ink).fillCircle(side * spread, y, 15);
      this.front.fillStyle(skin).fillCircle(side * spread, y, 10);
    }
  }

  private drawWave(): void {
    const g = this.front;
    const { skin, sleeve } = looks[this.rider.look];
    g.lineStyle(30, colours.ink).lineBetween(62, 4, 96, -70);
    g.lineStyle(20, sleeve).lineBetween(62, 4, 90, -56);
    g.fillStyle(colours.ink).fillCircle(98, -80, 19);
    g.fillStyle(skin).fillCircle(98, -80, 14);
  }

  private drawSparkle(y: number): void {
    const g = this.front;
    for (const [x, dy, size] of [
      [0, 0, 15],
      [22, 13, 8],
      [-22, 11, 9],
    ] as const) {
      g.fillStyle(colours.ink).fillPoints(spark(x, y + dy, size + 5), true);
      g.fillStyle(colours.gold).fillPoints(spark(x, y + dy, size), true);
    }
  }
}

function spark(x: number, y: number, size: number): Phaser.Math.Vector2[] {
  return Array.from({ length: 8 }, (_, i) => {
    const reach = i % 2 === 0 ? size : size * 0.36;
    return new Phaser.Math.Vector2(x + Math.cos((i * Math.PI) / 4) * reach, y + Math.sin((i * Math.PI) / 4) * reach);
  });
}
