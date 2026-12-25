import Phaser from 'phaser';
import { liveryOf, seasonOf, type Season } from '../config/journey';
import { colours } from '../config/look';
import { bake } from './bake';

type Time = 'morning' | 'evening' | 'night';

const SKIES: Record<Season, Record<Time, readonly [number, number]>> = {
  summer: { morning: [0x9fd0e6, 0xffe6c4], evening: [0xf0906a, 0xffd99a], night: [0x20264f, 0x5a4f8c] },
  rain: { morning: [0x8fa4b4, 0xd3dde0], evening: [0x7a6f8c, 0xe0b0a0], night: [0x1c2440, 0x4a5574] },
  mist: { morning: [0xc3d3dc, 0xf3efe6], evening: [0xb890a0, 0xf6dcc0], night: [0x2a3050, 0x6a6f94] },
  festival: { morning: [0x8fc8ee, 0xfff0cc], evening: [0x8a4f8c, 0xffb07a], night: [0x241c4f, 0x7a4a8c] },
  harvest: { morning: [0xa6d8e8, 0xffecb0], evening: [0xe07a4a, 0xffe0a0], night: [0x20264f, 0x6a4f7c] },
};
const GROUNDS: Record<Season, number> = { summer: 0xd9b98a, rain: 0xa89c88, mist: 0xccc0a8, festival: 0xd9b090, harvest: 0xe0c07a };

/** Nilavur, in any season and light. The far places are shown on postcards. */
export class Scenery extends Phaser.GameObjects.Container {
  private readonly sky: Phaser.GameObjects.Image;
  private readonly view: Phaser.GameObjects.Image;
  private readonly tint: Phaser.GameObjects.Graphics;
  private readonly season: Season;

  constructor(
    scene: Phaser.Scene,
    day: number,
    private readonly time: Time,
  ) {
    super(scene);
    this.season = seasonOf(day);
    this.sky = scene.add.image(0, 0, '__DEFAULT');
    this.view = scene.add.image(0, 0, 'scene-nilavur').setOrigin(0.5, 1);
    this.tint = scene.add.graphics();
    this.add([this.sky, this.view, this.tint]);
    scene.add.existing(this);
  }

  /** `drift` slides the view a little, for depth as the train rolls. */
  drift(by: number): void {
    this.view.x = this.scene.scale.gameSize.width / 2 + by;
  }

  /** `draw` may add still things in front of the sky, such as the platform and counter. */
  layOut(width: number, height: number, rail: number, draw?: (g: Phaser.GameObjects.Graphics) => void): void {
    const [top, horizon] = SKIES[this.season][this.time];
    bake(this.sky, `sky-${this.scene.scene.key}`, width, height, (g) => {
      g.fillLinearGradient(0, 0, 0, rail, [top, horizon]);
      g.fillRect(0, 0, width, height);
      g.fillStyle(GROUNDS[this.season]).fillRect(0, rail, width, height - rail);
      g.fillStyle(colours.ink, 0.75).fillRect(0, rail - 3, width, 7);
      draw?.(g);
    });
    this.view.setPosition(width / 2, rail).setScale(Math.max(1, (width + 80) / 2600));
    // Evening and night lay their colour over the hills. The platform stays bright enough to play on.
    const shade = this.time === 'night' ? [0x141a44, 0.5] : this.time === 'evening' ? [0xc4502a, 0.2] : this.season === 'mist' ? [0xffffff, 0.45] : [0, 0];
    this.tint.clear();
    if (shade[1]) this.tint.fillStyle(shade[0] ?? 0, shade[1]).fillRect(0, 0, width, rail);
  }
}

/** Loads the train of a day unless it is already here. */
export function loadTrain(scene: Phaser.Scene, day: number): void {
  const id = liveryOf(day);
  const add = (key: string, scale: number) => {
    if (!scene.textures.exists(key)) scene.load.svg(key, `assets/art/${key}.svg`, { scale });
  };
  add(`train-${id}-back`, 1);
  add(`train-${id}-front`, 1.5);
  add(`engine-${id}`, 1);
}
