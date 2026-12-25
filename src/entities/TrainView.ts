import Phaser from 'phaser';
import type { Livery } from '../config/journey';
import { colours } from '../config/look';
import { ride as numbers } from '../config/ride';
import type { Ride } from '../core/ride';
import { TRAIN } from '../scenes/layout';
import { RiderView } from './RiderView';

const { length } = numbers.carriage;

/** The whole train and everyone on it. In the evening it is mirrored, and comes from the other side. */
export class TrainView extends Phaser.GameObjects.Container {
  readonly riders: RiderView[];
  private readonly carriages: { x: number; parts: Phaser.GameObjects.Image[] }[] = [];
  private readonly wheels: Phaser.GameObjects.Graphics;
  /** People and their glasses swing as the train brakes and pulls away. */
  private swing = { angle: 0, turn: 0, speed: 0 };
  /** 1 when the train rolls left, -1 when it rolls right. */
  private readonly way: 1 | -1;

  constructor(scene: Phaser.Scene, ride: Ride, livery: Livery, garlands: boolean) {
    super(scene);
    this.way = ride.mode === 'morning' ? 1 : -1;
    const count = Math.floor((ride.riders.at(-1)?.x ?? 0) / length) + 1;
    const backs: Phaser.GameObjects.Image[] = [];
    const fronts: Phaser.GameObjects.Image[] = [];
    for (let i = 0; i < count; i++) {
      const x = this.way * (i * length + 400);
      const back = scene.add.image(x, -6, `train-${livery}-back`).setOrigin(0.5, 0);
      const front = scene.add.image(x, 34, `train-${livery}-front`).setOrigin(0.5, 0).setScale(1 / 1.5);
      const parts = [back, front];
      backs.push(back);
      fronts.push(front);
      if (garlands) {
        const garland = scene.add.image(x, 4, 'wedding-garland').setOrigin(0.5, 0).setScale(1 / 1.5);
        fronts.push(garland);
        parts.push(garland);
      }
      this.carriages.push({ x, parts });
    }
    const engineX = -this.way * 266;
    const engine = scene.add.image(engineX, -10, `engine-${livery}`).setOrigin(0.5, 0).setFlipX(this.way < 0);
    backs.push(engine);
    this.carriages.push({ x: engineX, parts: [engine] });
    this.wheels = scene.add.graphics();
    this.riders = ride.riders.map((rider) => new RiderView(scene, rider, this.way * rider.x, TRAIN.sill, ride.mode === 'evening'));
    this.add([...backs, ...this.riders.map(({ person }) => person), ...fronts, this.wheels, ...this.riders.map(({ front }) => front)]);
    scene.add.existing(this);
  }

  /** Puts the point `position` along the train under `spoutX`. */
  place(position: number, spoutX: number, width: number): void {
    this.x = spoutX - this.way * position;
    const isNear = (x: number, reach: number) => this.x + x > -reach && this.x + x < width + reach;
    for (const { x, parts } of this.carriages) for (const part of parts) part.setVisible(isNear(x, 460));
    for (const { person, front, x } of this.riders) {
      person.setVisible(isNear(x, 160));
      front.setVisible(isNear(x, 200));
    }
    this.drawWheels(position, width);
  }

  /** Leans everyone with the train's changes of speed. Whoever is being served holds still. */
  sway(speed: number, still: number | null, delta: number): void {
    const seconds = Math.min(0.04, delta / 1000);
    if (seconds <= 0) return;
    const { swing } = this;
    const push = Math.max(-2600, Math.min(2600, (speed - swing.speed) / seconds));
    swing.speed = speed;
    // A soft spring, pushed by the brakes.
    swing.turn += (this.way * push * 0.0022 - swing.angle * 130 - swing.turn * 9) * seconds;
    swing.angle = Math.max(-0.085, Math.min(0.085, swing.angle + swing.turn * seconds));
    this.riders.forEach(({ person, front }, index) => {
      const lean = index === still ? 0 : swing.angle;
      person.rotation += (lean * 0.8 - person.rotation) * 0.5;
      front.rotation += (lean - front.rotation) * 0.5;
    });
  }

  /** Spokes, so the wheels are seen to turn. */
  private drawWheels(position: number, width: number): void {
    const g = this.wheels.clear();
    g.lineStyle(4, colours.ink, 0.8);
    const turn = (-this.way * position) / 27;
    for (const { x, parts } of this.carriages) {
      if (parts.length === 1 || !parts[0]?.visible) continue;
      for (const wheel of [110, 190, 360, 440, 610, 690]) {
        const at = x - 400 + wheel;
        if (this.x + at < -40 || this.x + at > width + 40) continue;
        for (const spoke of [0, Math.PI / 2]) {
          const dx = Math.cos(turn + spoke) * 21;
          const dy = Math.sin(turn + spoke) * 21;
          g.lineBetween(at - dx, 366 - dy, at + dx, 366 + dy);
        }
      }
    }
  }
}
