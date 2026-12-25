import Phaser from 'phaser';
import { hooks, usableHooks, wantsFrom } from '../config/journey';
import { ART_SCALE, colours, reducedMotion } from '../config/look';
import { swap, todaysRiders } from '../core/day';
import { Button, MuteButton } from '../entities/Button';
import { drawSmallGlass, glassHeight } from '../entities/glass';
import { fit, ink, label } from '../entities/label';
import { sounds } from '../services/audio';
import { t } from '../services/i18n';
import { progress, save } from '../services/progress';
import { onConfirm, onResize, panel, wall } from './screen';

const COLUMNS = 4;
const CELL = { width: 164, height: 150 };
const GLASS = 0.6;
const SEEN = 7;

/** Twelve hooks. Glasses go out in the order they hang, so this is where the day is planned. */
export class ShelfScene extends Phaser.Scene {
  private chosen: number | null = null;
  private board!: Phaser.GameObjects.Container;

  constructor() {
    super('Shelf');
  }

  create(): void {
    this.chosen = null;
    sounds.playBackground('mist');
    const plans = progress.day >= wantsFrom;
    const back = this.add.image(0, 0, '__DEFAULT');
    const title = fit(label(this, 0, 0, t('day', { n: progress.day }), 60, colours.gold), 400);
    const waiting = plans ? this.drawWaiting() : fit(ink(this, 0, 0, '', 1), 1);
    this.board = this.add.container();
    const start = new Button(this, 0, 0, { width: 440, height: 104, text: t('start'), onPress: () => this.start() });
    const home = new Button(this, 60, 56, { width: 84, height: 76, icon: 'icon-stall', colour: 'plain', onPress: () => this.scene.start('Title') });
    const mute = new MuteButton(this, 0, 56);
    this.drawBoard();
    onResize(this, (width, height) => {
      wall(this, back, width, height);
      const spare = Math.max(0, height - 1000);
      title.setPosition(width / 2, 56 + spare * 0.12);
      waiting.setPosition(width / 2, 190 + spare * 0.3);
      this.board.setPosition(width / 2, 570 + spare * 0.42);
      start.setPosition(width / 2, height - 66 - spare * 0.22);
      mute.setX(width - 56);
      home.setY(56);
    });
    onConfirm(this, () => this.start());
  }

  /** Who is expected, and the glass each would love. */
  private drawWaiting(): Phaser.GameObjects.Container {
    const box = this.add.container(0, 0, [panel(this, 690, 168)]);
    box.add(fit(ink(this, 0, -66, t('expected'), 26), 640).setAlpha(0.85));
    // The monkey is a surprise.
    const riders = todaysRiders(progress).filter(({ role }) => role !== 'monkey').slice(0, SEEN);
    riders.forEach(({ look, role, wants }, i) => {
      const x = (i - (riders.length - 1) / 2) * 94;
      const layer = (key: string) => this.add.image(x, 14, key).setOrigin(0.5, 222 / 244).setScale(0.29 / ART_SCALE);
      box.add([layer(`person-${look}`), layer(role === 'sleeper' ? 'face-asleep' : 'face-calm')]);
      if (!wants) return;
      const g = this.add.graphics({ x, y: 78 }).setScale(wants === 'cutting' ? 0.4 : 0.32);
      drawSmallGlass(g, wants, { bold: true });
      box.add(g);
    });
    return box;
  }

  private drawBoard(): void {
    const { shelf } = progress;
    this.board.removeAll(true);
    const rows = Math.ceil(hooks / COLUMNS);
    const width = COLUMNS * CELL.width + 34;
    const height = rows * CELL.height + 24;
    const wood = this.add.graphics();
    wood.fillStyle(colours.ink).fillRoundedRect(-width / 2 - 6, -height / 2 - 6, width + 12, height + 12, 22);
    wood.fillStyle(0xa8653a).fillRoundedRect(-width / 2, -height / 2, width, height, 18);
    wood.fillStyle(colours.ink, 0.12);
    for (let row = 1; row < rows; row++) wood.fillRect(-width / 2, -height / 2 + row * CELL.height + 8, width, 5);
    this.board.add(wood);
    for (let hook = 0; hook < hooks; hook++) {
      const x = ((hook % COLUMNS) - (COLUMNS - 1) / 2) * CELL.width;
      const y = (Math.floor(hook / COLUMNS) - (rows - 1) / 2) * CELL.height;
      if (hook === hooks - 1) this.drawLastHook(x, y);
      else this.drawHook(hook, x, y, 1);
    }
    const spare = shelf.length - usableHooks;
    if (spare > 0) {
      const y = height / 2 + 66;
      for (let i = 0; i < spare; i++) this.drawHook(usableHooks + i, (i - (spare - 1) / 2) * Math.min(96, 640 / spare), y, 0.68);
    }
  }

  private drawHook(place: number, x: number, y: number, size: number): void {
    const glass = progress.shelf[place];
    const g = this.add.graphics({ x, y });
    if (size === 1) {
      g.fillStyle(colours.ink).fillCircle(0, -CELL.height / 2 + 20, 9);
      g.fillStyle(0xd9a24a).fillCircle(0, -CELL.height / 2 + 20, 5);
    }
    this.board.add(g);
    if (!glass) return;
    if (this.chosen === place) g.fillStyle(colours.gold, 0.55).fillRoundedRect(-CELL.width * size * 0.45, -CELL.height * size * 0.46, CELL.width * size * 0.9, CELL.height * size * 0.94, 18);
    const picture = this.add.graphics({ x, y: y + 60 * size }).setScale(GLASS * size);
    drawSmallGlass(picture, glass.kind, { bold: true });
    this.board.add(picture);
    if (size === 1) this.board.add(label(this, x - 58, y - 44, String(place + 1), 26));
    const area = this.add.zone(x, y, CELL.width * size, CELL.height * size).setInteractive({ useHandCursor: true });
    area.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => this.choose(place));
    this.board.add(area);
    if (this.chosen === place && !reducedMotion()) {
      this.tweens.add({ targets: picture, y: picture.y - 9, duration: 260, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
  }

  /** The hook that has been empty for years. */
  private drawLastHook(x: number, y: number): void {
    const g = this.add.graphics({ x, y });
    g.fillStyle(colours.ink).fillCircle(0, -CELL.height / 2 + 20, 9);
    g.fillStyle(0x7fb2ea).fillCircle(0, -CELL.height / 2 + 20, 5);
    this.board.add(g);
    const glass = this.add.graphics({ x, y: y + 60 }).setScale(GLASS);
    if (progress.ended) {
      drawSmallGlass(glass, 'plain', { blue: true });
    } else {
      // A paler patch of wood, the shape of what used to hang here.
      const top = -glassHeight('plain');
      glass.fillStyle(0xc98a58, 0.9).fillPoints(
        [
          [-38, 0],
          [-53, top],
          [53, top],
          [38, 0],
        ].map(([px, py]) => new Phaser.Math.Vector2(px, py)),
        true,
      );
    }
    this.board.add(glass);
  }

  private choose(place: number): void {
    if (this.chosen === null || this.chosen === place) {
      this.chosen = this.chosen === place ? null : place;
      sounds.tap();
    } else {
      swap(progress, this.chosen, place);
      this.chosen = null;
      save();
      sounds.clink(true);
    }
    this.drawBoard();
  }

  private start(): void {
    this.scene.start('Ride', {});
  }
}
