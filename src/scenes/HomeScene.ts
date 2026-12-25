import Phaser from 'phaser';
import { glassStyles } from '../config/glasses';
import { ART_SCALE, colours, reducedMotion } from '../config/look';
import type { LifeId } from '../config/people';
import type { Homecoming } from '../core/day';
import { Button, MuteButton } from '../entities/Button';
import { drawSmallGlass, glassHeight } from '../entities/glass';
import { fit, ink, label } from '../entities/label';
import { sounds } from '../services/audio';
import { t } from '../services/i18n';
import { progress } from '../services/progress';
import type { CardData } from './CardScene';
import { onConfirm, onResize, panel, wall } from './screen';

export interface HomeData {
  day: number;
  home: Homecoming[];
  moments: LifeId[];
  /** This morning's tune, with a gap for every glass that went wrong. */
  tune: (number | null)[];
}

const COLUMNS = 4;
const CELL = { width: 160, height: 176 };

/** Night. The glasses are washed, and what was inside them is laid out. */
export class HomeScene extends Phaser.Scene {
  private leaving = false;

  constructor() {
    super('Home');
  }

  create(data: HomeData): void {
    this.leaving = false;
    const calm = reducedMotion();
    sounds.playBackground('mist');
    const back = this.add.image(0, 0, '__DEFAULT');
    const title = fit(label(this, 0, 0, t('home'), 58, colours.gold), 520);
    const rows = Math.max(1, Math.ceil(data.home.length / COLUMNS));
    const card = this.add.container(0, 0, [panel(this, 690, rows * CELL.height + 40)]);
    if (data.home.length === 0) card.add(ink(this, 0, 0, t('nobody'), 34, 560));
    data.home.forEach((entry, i) => {
      const inRow = Math.min(COLUMNS, data.home.length - Math.floor(i / COLUMNS) * COLUMNS);
      const x = ((i % COLUMNS) - (inRow - 1) / 2) * CELL.width;
      const y = (Math.floor(i / COLUMNS) - (rows - 1) / 2) * CELL.height;
      this.addEntry(card, entry, x, y, 250 + i * 230, calm);
    });
    const next = new Button(this, 0, 0, { width: 420, height: 108, text: t('next'), onPress: () => this.leave(data) });
    const mute = new MuteButton(this, 0, 56);
    onResize(this, (width, height) => {
      wall(this, back, width, height);
      const middle = height / 2 - 10;
      card.setPosition(width / 2, middle);
      title.setPosition(width / 2, middle - (rows * CELL.height) / 2 - 78);
      next.setPosition(width / 2, middle + (rows * CELL.height) / 2 + 106);
      mute.setX(width - 56);
    });
    // The day's tune, as the player poured it.
    this.time.delayedCall(400 + data.home.length * 230, () => sounds.playTune(data.tune));
    onConfirm(this, () => this.leave(data));
  }

  private addEntry(card: Phaser.GameObjects.Container, { glass, look, trinket, newGlass, note }: Homecoming, x: number, y: number, delay: number, calm: boolean): void {
    const cell = this.add.container(x, y);
    card.add(cell);
    const g = this.add.graphics({ x: -26, y: 60 }).setScale(0.62);
    drawSmallGlass(g, glass.kind, { bold: true });
    // Who had it, small, beside their glass.
    const face = (key: string) => this.add.image(42, 60, key).setOrigin(0.5, 222 / 244).setScale(0.34 / ART_SCALE);
    cell.add(look === 'monkey' ? [face('monkey'), g] : [face(`person-${look}`), face('face-happy'), g]);
    const inside: Phaser.GameObjects.GameObject[] = [];
    if (trinket) inside.push(this.add.image(0, 0, `thing-${trinket}`).setScale(0.62 / ART_SCALE));
    if (note !== null) inside.push(this.add.image(0, 0, 'icon-book').setScale(0.72 / ART_SCALE));
    if (newGlass) {
      const small = this.add.graphics({ y: 30 }).setScale(0.4);
      drawSmallGlass(small, newGlass.kind, { bold: true });
      inside.push(small);
    }
    if (inside.length > 0) {
      const top = 60 - glassHeight(glass.kind) * 0.62 - 26;
      const gift = this.add.container(-26, top, inside.map((thing, i) => (thing as Phaser.GameObjects.Image).setX((i - (inside.length - 1) / 2) * 46)));
      cell.add(gift);
      if (!calm) {
        gift.setScale(0);
        this.tweens.add({ targets: gift, scale: 1, y: { from: 20, to: top }, delay: delay + 160, duration: 380, ease: 'Back.easeOut' });
      }
      this.time.delayedCall(delay + 160, () => sounds.found());
    }
    this.time.delayedCall(delay, () => sounds.clink(true));
    if (calm) return;
    cell.setAlpha(0);
    this.tweens.add({ targets: cell, alpha: 1, delay, duration: 160 });
  }

  private leave({ home, moments }: HomeData): void {
    if (this.leaving) return;
    this.leaving = true;
    const cards: CardData[] = [];
    for (const { note } of home) if (note !== null) cards.push({ type: 'note', note });
    for (const { newGlass } of home) {
      if (!newGlass) continue;
      // Only a kind never seen before gets a card.
      const known = progress.shelf.filter(({ kind }) => kind === newGlass.kind).length + progress.away.filter(({ glass }) => glass.kind === newGlass.kind).length;
      if (known === 1 && glassStyles[newGlass.kind].from) cards.push({ type: 'glass', kind: newGlass.kind });
    }
    for (const life of moments) cards.push({ type: 'life', life });
    if (progress.day === 10) cards.push({ type: 'glass', kind: 'clay' });
    if (cards.length > 0) this.scene.start('Card', { cards, next: 'Shelf' });
    else this.scene.start('Shelf');
  }
}
