import Phaser from 'phaser';
import { colours } from '../config/look';
import { passengerKinds } from '../config/passengers';
import type { StallWindow } from '../core/stall';
import type { Layout } from '../scenes/layout';
import { PassengerView } from './Passenger';

const OVERHANG = 60;

/** The carriage with its windows, passengers and patience bars. Moves as one piece. */
export class TrainView extends Phaser.GameObjects.Container {
  readonly passengers: PassengerView[];
  private readonly back: Phaser.GameObjects.Graphics;
  private readonly front: Phaser.GameObjects.Graphics;
  private readonly bars: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, count: number) {
    super(scene);
    this.back = scene.add.graphics();
    this.passengers = Array.from({ length: count }, () => new PassengerView(scene));
    // In front of the passengers, so they sit inside the train.
    this.front = scene.add.graphics();
    this.bars = scene.add.graphics();
    this.add([this.back, ...this.passengers, this.front, this.bars]);
    scene.add.existing(this);
  }

  drawCarriage(layout: Layout): void {
    const { width, windowTop, windowHeight, windowWidth, columnX } = layout;
    const sill = windowTop + windowHeight;
    const columns = this.passengers.map((_, column) => columnX(column));
    const back = this.back.clear();
    back.fillStyle(colours.trainTrim).fillRoundedRect(-OVERHANG, windowTop - 56, width + OVERHANG * 2, 40, 18);
    back.fillStyle(colours.train).fillRect(-OVERHANG, windowTop - 40, width + OVERHANG * 2, windowHeight + 110);
    for (const x of columns) {
      back.fillStyle(colours.windowBack).fillRoundedRect(x - windowWidth / 2, windowTop, windowWidth, windowHeight, 22);
    }
    const front = this.front.clear();
    front.fillStyle(colours.train).fillRect(-OVERHANG, sill, width + OVERHANG * 2, 70);
    front.fillStyle(colours.ink);
    for (let x = 0; x <= width; x += width / 6) front.fillCircle(x, sill + 78, 22);
    front.fillStyle(colours.trainTrim).fillRect(-OVERHANG, sill + 58, width + OVERHANG * 2, 14);
    for (const x of columns) {
      const left = x - windowWidth / 2;
      front.lineStyle(8, colours.trainTrim).strokeRoundedRect(left, windowTop, windowWidth, windowHeight, 22);
      front.fillStyle(colours.kettle).fillRoundedRect(left - 8, sill - 8, windowWidth + 16, 18, 6);
    }
  }

  /** Shows how long each passenger will wait: a shrinking bar, and their face. */
  updatePatience(windows: readonly StallWindow[], layout: Layout, frozen: boolean, time: number): void {
    const g = this.bars.clear();
    const width = layout.windowWidth - 40;
    const y = layout.windowTop + layout.windowHeight + 26;
    windows.forEach((window, column) => {
      this.passengers[column]?.idle(time, column);
      if (window.phase !== 'waiting' || frozen) return;
      const share = Math.min(1, window.passenger.patienceLeft / passengerKinds[window.passenger.type].patience);
      this.passengers[column]?.setMood(share > 0.5 ? 'waiting' : share > 0.25 ? 'worried' : 'cross');
      const left = layout.columnX(column) - width / 2;
      const colour = share > 0.5 ? colours.green : share > 0.25 ? colours.amber : colours.red;
      g.fillStyle(colours.ink, 0.6).fillRoundedRect(left - 3, y - 3, width + 6, 20, 10);
      if (share > 0.03) g.fillStyle(colour).fillRoundedRect(left, y, Math.max(14, width * share), 14, 7);
    });
  }
}
