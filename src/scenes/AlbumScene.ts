import Phaser from 'phaser';
import { noteDays, trinkets } from '../config/journey';
import { ART_SCALE, colours } from '../config/look';
import { lives } from '../config/people';
import { Button, MuteButton } from '../entities/Button';
import { fit, ink, label } from '../entities/label';
import { t, type TextKey } from '../services/i18n';
import { progress } from '../services/progress';
import type { CardData } from './CardScene';
import { onResize, panel, wall } from './screen';

type Tab = 'things' | 'people' | 'story';
const TABS: readonly Tab[] = ['things', 'people', 'story'];
const WIDTH = 680;
const HEIGHT = 620;

/** Everything that has come home: small things, people met again, and the story so far. */
export class AlbumScene extends Phaser.Scene {
  private tab: Tab = 'things';

  constructor() {
    super('Album');
  }

  init(data: { tab?: Tab }): void {
    this.tab = data.tab ?? 'things';
  }

  create(): void {
    const back = this.add.image(0, 0, '__DEFAULT');
    const title = fit(label(this, 0, 0, t('album'), 58, colours.gold), 460);
    const page = this.add.container(0, 0, [panel(this, WIDTH, HEIGHT)]);
    this[this.tab](page);
    const tabs = this.add.container();
    TABS.forEach((tab, i) => {
      tabs.add(
        new Button(this, (i - 1) * 226, 0, {
          width: 212,
          height: 82,
          text: t(tab),
          textSize: 34,
          colour: tab === this.tab ? 'green' : 'plain',
          onPress: () => this.scene.start('Album', { tab }),
        }),
      );
    });
    const done = new Button(this, 0, 0, { width: 300, height: 96, text: t('done'), onPress: () => this.scene.start('Title') });
    const mute = new MuteButton(this, 0, 56);
    onResize(this, (width, height) => {
      wall(this, back, width, height);
      const middle = height / 2 + 24;
      title.setPosition(width / 2, middle - 446);
      tabs.setPosition(width / 2, middle - 366);
      page.setPosition(width / 2, middle);
      done.setPosition(width / 2, middle + 392);
      mute.setX(width - 56);
    });
  }

  private things(page: Phaser.GameObjects.Container): void {
    trinkets.forEach((name, i) => {
      const x = ((i % 4) - 1.5) * 158;
      const y = (Math.floor(i / 4) - 1.5) * 146;
      const isFound = progress.trinkets.includes(name);
      const g = this.add.graphics({ x, y });
      g.fillStyle(isFound ? 0xffe9bd : colours.panelShade, isFound ? 1 : 0.6).fillRoundedRect(-68, -62, 136, 124, 20);
      page.add(g);
      if (isFound) page.add(this.add.image(x, y, `thing-${name}`).setScale(1.02 / ART_SCALE));
      else page.add(ink(this, x, y, '?', 48).setAlpha(0.35));
    });
  }

  private people(page: Phaser.GameObjects.Container): void {
    lives.forEach(({ id, looks }, i) => {
      const last = i === lives.length - 1;
      const x = last ? 0 : ((i % 3) - 1) * 212;
      const y = (Math.floor(i / 3) - 1) * 194;
      const isFound = progress.moments.includes(id);
      const g = this.add.graphics({ x, y });
      g.fillStyle(colours.ink).fillRoundedRect(-97, -89, 194, 178, 14);
      g.fillStyle(isFound ? 0xffd9a8 : colours.panelShade).fillRoundedRect(-92, -84, 184, 168, 11);
      page.add(g);
      if (!isFound) {
        page.add(ink(this, x, y, '?', 60).setAlpha(0.35));
        return;
      }
      looks.forEach((look, n) => {
        const at = x + (n - (looks.length - 1) / 2) * 74;
        const layer = (key: string) => this.add.image(at, y + 74, key).setOrigin(0.5, 222 / 244).setScale((looks.length > 1 ? 0.5 : 0.7) / ART_SCALE);
        page.add([layer(`person-${look}`), layer('face-happy')]);
      });
      this.opens(page, x, y, 194, 178, { type: 'life', life: id });
    });
  }

  private story(page: Phaser.GameObjects.Container): void {
    noteDays.forEach((_, i) => {
      const y = (i - (noteDays.length - 1) / 2) * 84;
      const isFound = i < progress.notes;
      const g = this.add.graphics({ x: 0, y });
      g.fillStyle(isFound ? 0xffe9bd : colours.panelShade, isFound ? 1 : 0.6).fillRoundedRect(-316, -37, 632, 74, 16);
      const words = fit(ink(this, 0, y, isFound ? t(`note${i + 1}` as TextKey) : '?', 27), 590);
      page.add([g, words.setAlpha(isFound ? 1 : 0.35)]);
      if (isFound) this.opens(page, 0, y, 632, 74, { type: 'note', note: i + 1 });
    });
  }

  private opens(page: Phaser.GameObjects.Container, x: number, y: number, width: number, height: number, card: CardData): void {
    const area = this.add.zone(x, y, width, height).setInteractive({ useHandCursor: true });
    area.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => this.scene.start('Card', { cards: [card], next: 'Album' }));
    page.add(area);
  }
}
