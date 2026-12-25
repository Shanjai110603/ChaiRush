import Phaser from 'phaser';
import { colours } from '../config/look';
import type { StationId } from '../config/stations';
import type { StallWindow } from '../core/stall';
import type { Layout } from '../scenes/layout';
import { PassengerView } from './Passenger';

const BAR_WIDTH = 164;

/** The carriage with its windows, passengers and patience bars. Moves as one piece. */
export class TrainView extends Phaser.GameObjects.Container {
  readonly passengers: PassengerView[];
  private readonly back: Phaser.GameObjects.Image;
  private readonly front: Phaser.GameObjects.Image;
  private readonly garland: Phaser.GameObjects.Image;
  private readonly bars: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, count: number, station: StationId, wedding: boolean) {
    super(scene);
    this.back = scene.add.image(0, 0, `train-${station}-back`).setOrigin(0.5, 0);
    this.passengers = Array.from({ length: count }, () => new PassengerView(scene));
    // In front of the passengers, so they sit inside the train.
    this.front = scene.add.image(0, 0, `train-${station}-front`).setOrigin(0.5, 0).setScale(1 / 1.5);
    this.garland = scene.add.image(0, 0, 'wedding-garland').setOrigin(0.5, 0).setScale(1 / 1.5).setVisible(wedding);
    this.bars = scene.add.graphics();
    this.add([this.back, ...this.passengers, this.front, this.garland, this.bars]);
    scene.add.existing(this);
  }

  layOut({ width, trainTop }: Layout): void {
    // The pictures start a little above and beside the carriage, to leave room for outlines.
    this.back.setPosition(width / 2, trainTop - 6);
    this.front.setPosition(width / 2, trainTop + 34);
    this.garland.setPosition(width / 2, trainTop + 4);
  }

  /** Shows how long each passenger will wait: a shrinking bar, and their face. */
  updatePatience(windows: readonly StallWindow[], layout: Layout, frozen: boolean, time: number, calm: boolean): void {
    const g = this.bars.clear();
    const y = layout.sill + 20;
    windows.forEach((window, column) => {
      if (!calm) this.passengers[column]?.idle(time, column);
      if (window.phase !== 'waiting' || frozen) return;
      const share = Math.min(1, window.passenger.patienceLeft / window.passenger.patience);
      this.passengers[column]?.setMood(share > 0.5 ? 'waiting' : share > 0.25 ? 'worried' : 'cross');
      const left = layout.columnX(column) - BAR_WIDTH / 2;
      const colour = share > 0.5 ? colours.green : share > 0.25 ? colours.amber : colours.red;
      g.fillStyle(colours.ink).fillRoundedRect(left - 4, y - 4, BAR_WIDTH + 8, 28, 14);
      if (share > 0.03) g.fillStyle(colour).fillRoundedRect(left, y, Math.max(20, BAR_WIDTH * share), 20, 10);
    });
  }
}
