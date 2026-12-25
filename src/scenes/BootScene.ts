import Phaser from 'phaser';
import { trinkets } from '../config/journey';
import { ART_SCALE, colours } from '../config/look';
import { looks } from '../config/people';
import { loadTrain } from '../entities/Scenery';
import { progress } from '../services/progress';

const COMMON = [
  ...[...Object.keys(looks).filter((name) => name !== 'monkey'), 'meera', 'mother', 'grandfather'].map((name) => `person-${name}`),
  ...['waiting', 'asleep', 'worried', 'cross', 'happy', 'calm', 'meh', 'shocked', 'sad'].map((name) => `face-${name}`),
  ...trinkets.map((name) => `thing-${name}`),
  ...['book', 'stall'].map((name) => `icon-${name}`),
  ...['kettle', 'kettle-gold', 'monkey', 'wedding-garland', 'awning', 'counter-lights', 'counter-flowers'],
  ...[0, 1, 2, 3].map((stage) => `stall-${stage}`),
];

/** Loads what every screen shares, and today's train. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    const { width, height } = this.scale.gameSize;
    const bar = this.add.graphics();
    this.load.on(Phaser.Loader.Events.PROGRESS, (share: number) => {
      bar.clear().fillStyle(colours.ink, 0.25).fillRoundedRect(width / 2 - 150, height / 2 - 12, 300, 24, 12);
      if (share > 0.08) bar.fillStyle(colours.button).fillRoundedRect(width / 2 - 146, height / 2 - 8, 292 * share, 16, 8);
    });
    for (const name of COMMON) this.load.svg(name, `assets/art/${name}.svg`, { scale: ART_SCALE });
    this.load.svg('scene-nilavur', 'assets/art/scene-nilavur.svg', { scale: 1 });
    loadTrain(this, progress.day);
  }

  create(): void {
    this.scene.start('Title');
  }
}
