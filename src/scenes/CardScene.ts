import Phaser from 'phaser';
import { glassStyles, type GlassKind } from '../config/glasses';
import { ART_SCALE, colours, reducedMotion } from '../config/look';
import { lives, type LifeId } from '../config/people';
import { Button, MuteButton } from '../entities/Button';
import { drawSmallGlass, glassHeight } from '../entities/glass';
import { fit, ink, label } from '../entities/label';
import { sounds } from '../services/audio';
import { t, type TextKey } from '../services/i18n';
import { onConfirm, onResize, panel, wall } from './screen';

export type CardData =
  | { type: 'note'; note: number }
  | { type: 'glass'; kind: GlassKind }
  | { type: 'life'; life: LifeId }
  | { type: 'ending' };

interface Data {
  cards: CardData[];
  /** Scene to open afterwards. */
  next: string;
}

const WIDTH = 620;
const HEIGHT = 640;
const PICTURE = { width: 570, height: 356, y: -122 };

/** One picture and a few words: a piece of the story, a new glass, or a glimpse of a life. */
export class CardScene extends Phaser.Scene {
  private cards: CardData[] = [];
  private next = 'Title';

  constructor() {
    super('Card');
  }

  init({ cards, next }: Data): void {
    this.cards = cards;
    this.next = next;
  }

  preload(): void {
    const key = this.pictureKey(this.cards[0]);
    if (key && !this.textures.exists(key)) this.load.svg(key, `assets/art/${key}.svg`, { scale: key.startsWith('scene') ? 1 : 1.6 });
  }

  create(): void {
    const card = this.cards[0];
    if (!card) {
      this.scene.start(this.next);
      return;
    }
    const back = this.add.image(0, 0, '__DEFAULT');
    const page = this.add.container(0, 0, [panel(this, WIDTH, HEIGHT), ...this.picture(card)]);
    const words = ink(this, 0, 172, t(this.words(card)), 37, 540);
    page.add(words.setScale(Math.min(1, 196 / words.height)));
    const heading = fit(label(this, 0, 0, t(this.title(card)), 58, colours.gold), 660);
    const done = new Button(this, 0, 0, { width: 320, height: 104, text: t('next'), onPress: () => this.leave() });
    const mute = new MuteButton(this, 0, 56);
    onResize(this, (width, height) => {
      wall(this, back, width, height);
      const middle = height / 2 - 10;
      page.setPosition(width / 2, middle);
      heading.setPosition(width / 2, middle - HEIGHT / 2 - 62);
      done.setPosition(width / 2, middle + HEIGHT / 2 + 88);
      mute.setX(width - 56);
    });
    onConfirm(this, () => this.leave());
    sounds.page();
    if (!reducedMotion()) this.tweens.add({ targets: page, scale: { from: 0.7, to: 1 }, angle: { from: -6, to: 0 }, duration: 420, ease: 'Back.easeOut' });
  }

  private pictureKey(card: CardData | undefined): string | null {
    switch (card?.type) {
      case 'note':
        return `note-${card.note}`;
      case 'ending':
        return 'ending';
      case 'glass':
        return `scene-${glassStyles[card.kind].from ?? 'nilavur'}`;
      default:
        return null;
    }
  }

  private title(card: CardData): TextKey {
    if (card.type === 'glass') return `glass-${card.kind}`;
    if (card.type === 'life') return 'life';
    return card.type === 'ending' ? 'endingTitle' : 'noteTitle';
  }

  private words(card: CardData): TextKey {
    switch (card.type) {
      case 'note':
        return `note${card.note}` as TextKey;
      case 'glass':
        return `glass-${card.kind}-info`;
      case 'life':
        return `life-${card.life}`;
      case 'ending':
        return 'ending';
    }
  }

  private picture(card: CardData): Phaser.GameObjects.GameObject[] {
    const { width, height, y } = PICTURE;
    if (card.type === 'note' || card.type === 'ending') {
      return [this.add.image(0, y, this.pictureKey(card) ?? '').setScale(width / 480 / 1.6)];
    }
    const frame = this.add.graphics();
    frame.fillStyle(colours.ink).fillRoundedRect(-width / 2 - 5, y - height / 2 - 5, width + 10, height + 10, 26);
    frame.fillStyle(card.type === 'life' ? 0xffd9a8 : 0xbfe0ea).fillRoundedRect(-width / 2, y - height / 2, width, height, 22);
    if (card.type === 'life') {
      const found = lives.find(({ id }) => id === card.life);
      const looks = found?.looks ?? [];
      const people = looks.flatMap((look, i) => {
        const x = (i - (looks.length - 1) / 2) * 190;
        const layer = (key: string) => this.add.image(x, y + height / 2 - 26, key).setOrigin(0.5, 222 / 244).setScale(1.25 / ART_SCALE);
        return [layer(`person-${look}`), layer(card.life === 'student1' ? 'face-asleep' : 'face-happy')];
      });
      return [frame, ...people];
    }
    // A postcard of where the glass has been, with the glass in front.
    const view = this.add.image(0, y + height / 2, this.pictureKey(card) ?? '').setOrigin(0.5, 1);
    view.setCrop(view.width / 2 - width * 0.95, view.height - height * 1.9, width * 1.9, height * 1.9).setScale(1 / 1.9);
    const glass = this.add.graphics({ x: 0, y: y + height / 2 - 16 });
    glass.fillStyle(colours.ink, 0.25).fillEllipse(0, 0, 170, 24);
    drawSmallGlass(glass, card.kind, { bold: true });
    glass.setScale(Math.min(1.3, 220 / glassHeight(card.kind)));
    return [frame, view, glass];
  }

  private leave(): void {
    const cards = this.cards.slice(1);
    if (cards.length > 0) this.scene.start('Card', { cards, next: this.next });
    else this.scene.start(this.next);
  }
}
