import Phaser from 'phaser';
import { ART_SCALE, colours, reducedMotion } from '../config/look';
import { PAGE_COUNT } from '../config/story';
import { stationFor } from '../core/stations';
import { Button, MuteButton } from '../entities/Button';
import { fit, ink, label } from '../entities/label';
import { loadStation, Scenery } from '../entities/Scenery';
import { sounds } from '../services/audio';
import { t, type TextKey } from '../services/i18n';
import { progress, save } from '../services/progress';
import { onConfirm, onResize, panel } from './screen';

export interface BookData {
  /** 1 to 12, or 13 for the ending. */
  page: number;
  /** Scene to open afterwards. */
  next: string;
  /** Show just this page, because it was found on the train that left. */
  reveal?: boolean;
}

const ENDING = PAGE_COUNT + 1;
const WIDTH = 620;
const HEIGHT = 640;

/** The recipe book, one page at a time. */
export class BookScene extends Phaser.Scene {
  private data_!: BookData;

  constructor() {
    super('Book');
  }

  init(data: BookData): void {
    this.data_ = data;
  }

  preload(): void {
    loadStation(this, stationFor(progress.train));
    const { page } = this.data_;
    const key = page === ENDING ? 'ending' : `page-${page}`;
    if (this.isFound(page) && !this.textures.exists(key)) this.load.svg(key, `assets/art/${key}.svg`, { scale: 1.6 });
  }

  create(): void {
    const { page, reveal } = this.data_;
    const station = stationFor(progress.train);
    const scenery = new Scenery(this, station);
    const card = this.add.container(0, 0, this.drawPage(page));
    const title = reveal && page !== ENDING ? t('pageFound') : t('book');
    const heading = fit(label(this, 0, 0, title, 60, colours.gold), 660);
    const mute = new MuteButton(this, 0, 52);
    const done = new Button(this, 0, 0, { width: 300, height: 100, text: t('done'), onPress: () => this.leave() });
    const arrows = reveal ? [] : [-1, 1].map((step) => this.arrow(step));

    onResize(this, (width, height) => {
      const middle = height / 2 - 10;
      scenery.layOut(width, height, height * 0.72);
      card.setPosition(width / 2, middle);
      heading.setPosition(width / 2, middle - HEIGHT / 2 - 64);
      done.setPosition(width / 2, middle + HEIGHT / 2 + 88);
      arrows.forEach((arrow, i) => arrow.setPosition(width / 2 + (i === 0 ? -245 : 245), middle + HEIGHT / 2 + 88));
      mute.setX(width - 56);
    });
    onConfirm(this, () => this.leave());
    if (!reveal) return;
    sounds.page();
    if (!reducedMotion()) this.tweens.add({ targets: card, scale: { from: 0.6, to: 1 }, angle: { from: -8, to: 0 }, duration: 450, ease: 'Back.easeOut' });
  }

  private isFound(page: number): boolean {
    return page === ENDING ? progress.pages === PAGE_COUNT : page <= progress.pages;
  }

  private drawPage(page: number): Phaser.GameObjects.GameObject[] {
    const parts: Phaser.GameObjects.GameObject[] = [panel(this, WIDTH, HEIGHT)];
    if (page !== ENDING) parts.push(ink(this, 0, HEIGHT / 2 - 32, `${page} / ${PAGE_COUNT}`, 28).setAlpha(0.7));
    if (!this.isFound(page)) {
      parts.push(this.add.image(0, -110, 'icon-book').setScale(2.4 / ART_SCALE).setAlpha(0.35), ink(this, 0, 140, t('pageMissing'), 36, 520));
      return parts;
    }
    const picture = this.add.image(0, -120, page === ENDING ? 'ending' : `page-${page}`).setScale((WIDTH - 50) / 480 / 1.6);
    const words = ink(this, 0, 168, t(page === ENDING ? 'ending' : (`page${page}` as TextKey)), 38, 540);
    words.setScale(Math.min(1, 200 / words.height));
    return [...parts, picture, words];
  }

  private arrow(step: number): Button {
    const last = progress.pages === PAGE_COUNT ? ENDING : PAGE_COUNT;
    const page = this.data_.page + step;
    const button = new Button(this, 0, 0, {
      width: 110,
      height: 100,
      colour: 'plain',
      onPress: () => this.scene.start('Book', { ...this.data_, page }),
    });
    const g = this.add.graphics();
    g.fillStyle(colours.ink).fillTriangle(-14 * step, -24, -14 * step, 16, 18 * step, -4);
    button.add(g);
    return button.setVisible(page >= 1 && page <= last);
  }

  private leave(): void {
    const { page, next, reveal } = this.data_;
    if (reveal && page === PAGE_COUNT && !progress.endingSeen) {
      progress.endingSeen = true;
      save();
      this.scene.start('Book', { page: ENDING, next, reveal: true });
      return;
    }
    this.scene.start(next, next === 'Shop' ? { next: 'Play' } : {});
  }
}
