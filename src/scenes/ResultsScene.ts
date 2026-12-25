import Phaser from 'phaser';
import { ART_SCALE, colours, reducedMotion } from '../config/look';
import { upgradeIds } from '../config/upgrades';
import { canBuy } from '../core/economy';
import type { TrainStats } from '../core/train';
import { Button } from '../entities/Button';
import { ink } from '../entities/label';
import { sounds } from '../services/audio';
import { t } from '../services/i18n';
import { progress } from '../services/progress';
import type { BookData } from './BookScene';
import { onConfirm, onResize, panel } from './screen';

export interface ResultsData {
  train: number;
  stars: number;
  stats: TrainStats;
  earned: number;
  pageFound: boolean;
}

const WIDTH = 610;
const HEIGHT = 690;

/** Shown over the empty platform once a train has gone. */
export class ResultsScene extends Phaser.Scene {
  private pageFound = false;
  private leaving = false;

  constructor() {
    super('Results');
  }

  create(data: ResultsData): void {
    this.leaving = false;
    this.pageFound = data.pageFound;
    const calm = reducedMotion();
    const card = this.add.container(0, 0, [panel(this, WIDTH, HEIGHT), ink(this, 0, -290, t('train', { n: data.train }), 48)]);
    this.addStars(card, data.stars, calm);
    const served = data.stats.perfect + data.stats.good + data.stats.over;
    this.addFigure(card, -185, served, 'icon-cup');
    this.addFigure(card, 0, data.stats.perfect, null);
    this.addFigure(card, 185, data.earned, 'coin');

    // A short wait, so a thumb still pouring does not skip the results.
    this.time.delayedCall(500, () => {
      const next = new Button(this, 0, 172, { width: 480, height: 112, text: t('next'), onPress: () => this.leave('Play') });
      const affordable = upgradeIds.some((id) => canBuy(progress, id));
      const shop = new Button(this, 0, 288, {
        width: 400,
        height: 90,
        text: t('stall'),
        icon: 'icon-stall',
        colour: affordable ? 'green' : 'plain',
        onPress: () => this.leave('Shop'),
      });
      card.add([next, shop]);
    });
    onConfirm(this, () => this.leave('Play'));
    onResize(this, (width, height) => card.setPosition(width / 2, height / 2));
    if (!calm) this.tweens.add({ targets: card, alpha: { from: 0, to: 1 }, scale: { from: 0.9, to: 1 }, duration: 220 });
  }

  private leave(to: 'Play' | 'Shop'): void {
    if (this.leaving) return;
    this.leaving = true;
    sounds.unlock();
    this.scene.stop('Play');
    if (this.pageFound) {
      const book: BookData = { page: progress.pages, next: to, reveal: true };
      this.scene.start('Book', book);
    } else {
      this.scene.start(to, to === 'Shop' ? { next: 'Play' } : {});
    }
  }

  private addStars(card: Phaser.GameObjects.Container, stars: number, calm: boolean): void {
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 160;
      const y = i === 1 ? -168 : -148;
      const draw = (colour: number) => this.add.star(x, y, 5, 36, 70, colour).setStrokeStyle(8, colours.ink).setLineJoin('round');
      card.add(draw(colours.panelShade));
      if (i >= stars) continue;
      const star = draw(colours.gold);
      card.add(star);
      const delay = 350 + i * 320;
      this.time.delayedCall(delay, () => sounds.star(i));
      if (calm) continue;
      star.setScale(0);
      this.tweens.add({ targets: star, scale: 1, delay, duration: 280, ease: 'Back.easeOut' });
    }
  }

  /** A picture over a number. Without a picture name it draws the Perfect line. */
  private addFigure(card: Phaser.GameObjects.Container, x: number, value: number, picture: string | null): void {
    if (picture) {
      card.add(this.add.image(x, -18, picture).setScale((picture === 'coin' ? 1.2 : 0.72) / ART_SCALE));
    } else {
      const g = this.add.graphics({ x, y: -18 });
      for (const [colour, grow] of [
        [colours.ink, 6],
        [colours.gold, 0],
      ] as const) {
        g.fillStyle(colour).fillRect(-24 - grow, -5 - grow, 48 + grow * 2, 10 + grow * 2);
        for (const side of [-1, 1]) {
          const tip = side * (20 - grow * 1.4);
          const wide = side * (42 + grow);
          g.fillTriangle(tip, 0, wide, -16 - grow * 1.4, wide, 16 + grow * 1.4);
        }
      }
      card.add(g);
    }
    card.add(ink(this, x, 52, String(value), 50));
  }
}
