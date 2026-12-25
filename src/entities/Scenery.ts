import Phaser from 'phaser';
import { colours } from '../config/look';
import type { Station } from '../config/stations';
import { bake } from './bake';

/** Sky and view of a station, with the rail at `rail`. */
export class Scenery extends Phaser.GameObjects.Container {
  private readonly sky: Phaser.GameObjects.Image;
  private readonly view: Phaser.GameObjects.Image;

  constructor(
    scene: Phaser.Scene,
    private readonly station: Station,
  ) {
    super(scene);
    this.sky = scene.add.image(0, 0, '__DEFAULT');
    this.view = scene.add.image(0, 0, `scene-${station.id}`).setOrigin(0.5, 1);
    this.add([this.sky, this.view]);
    scene.add.existing(this);
  }

  /** `draw` may add still things in front of the sky, such as the platform and counter. */
  layOut(width: number, height: number, rail: number, draw?: (g: Phaser.GameObjects.Graphics) => void): void {
    const [top, horizon] = this.station.sky;
    bake(this.sky, `sky-${this.scene.scene.key}`, width, height, (g) => {
      g.fillLinearGradient(0, 0, 0, rail, [top, horizon]);
      g.fillRect(0, 0, width, height);
      g.fillStyle(this.station.platform).fillRect(0, rail, width, height - rail);
      g.fillStyle(colours.ink, 0.75).fillRect(0, rail - 3, width, 7);
      draw?.(g);
    });
    // Very wide screens stretch the view a little rather than show its ends.
    this.view.setPosition(width / 2, rail).setScale(Math.max(1, width / this.view.width));
  }
}

/** Loads a station's pictures unless they are already here. */
export function loadStation(scene: Phaser.Scene, { id, looks }: Station): void {
  const add = (key: string, scale: number) => {
    if (!scene.textures.exists(key)) scene.load.svg(key, `assets/art/${key}.svg`, { scale });
  };
  add(`scene-${id}`, 1);
  add(`train-${id}-back`, 1);
  add(`train-${id}-front`, 1.5);
  for (const look of looks) add(`person-${look}`, 1.5);
}
