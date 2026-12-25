import Phaser from 'phaser';
import { colours } from '../config/look';
import { passengerKinds } from '../config/passengers';
import type { StallWindow } from '../core/stall';
import type { Layout } from '../scenes/layout';
import { bake } from './bake';
import { PassengerView } from './Passenger';

const OVERHANG = 60;

/** The carriage with its windows, passengers and patience bars. Moves as one piece. */
export class TrainView extends Phaser.GameObjects.Container {
  readonly passengers: PassengerView[];
  private readonly back: Phaser.GameObjects.Image;
  private readonly front: Phaser.GameObjects.Image;
  private readonly bars: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, count: number) {
    super(scene);
    this.back = scene.add.image(0, 0, '__DEFAULT');
    this.passengers = Array.from({ length: count }, () => new PassengerView(scene));
    // In front of the passengers, so they sit inside the train.
    this.front = scene.add.image(0, 0, '__DEFAULT');
    this.bars = scene.add.graphics();
    this.add([this.back, ...this.passengers, this.front, this.bars]);
    scene.add.existing(this);
  }

  drawCarriage(layout: Layout): void {
    const { width, windowTop, windowHeight, windowWidth, columnX } = layout;
    const length = width + OVERHANG * 2;
    const roof = windowTop - 56;
    // Inside the textures, x starts at the end of the carriage and y at the roof.
    const lefts = this.passengers.map((_, column) => columnX(column) - windowWidth / 2 + OVERHANG);
    bake(this.back, 'train-back', length, windowHeight + 126, (g) => {
      g.fillStyle(colours.trainTrim).fillRoundedRect(0, 0, length, 40, 18);
      g.fillStyle(colours.train).fillRect(0, 16, length, windowHeight + 110);
      g.fillStyle(colours.windowBack);
      for (const left of lefts) g.fillRoundedRect(left, 56, windowWidth, windowHeight, 22);
    });
    this.back.setPosition(-OVERHANG, roof);

    const sill = 56 + windowHeight;
    bake(this.front, 'train-front', length, sill + 100, (g) => {
      g.fillStyle(colours.train).fillRect(0, sill, length, 70);
      g.fillStyle(colours.ink);
      for (let x = 0; x <= width; x += width / 6) g.fillCircle(x + OVERHANG, sill + 78, 22);
      g.fillStyle(colours.trainTrim).fillRect(0, sill + 58, length, 14);
      for (const left of lefts) {
        g.lineStyle(8, colours.trainTrim).strokeRoundedRect(left, 56, windowWidth, windowHeight, 22);
        g.fillStyle(colours.kettle).fillRoundedRect(left - 8, sill - 8, windowWidth + 16, 18, 6);
      }
    });
    this.front.setPosition(-OVERHANG, roof);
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
