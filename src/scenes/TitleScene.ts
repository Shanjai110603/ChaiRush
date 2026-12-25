import Phaser from 'phaser';
import { ART_SCALE, colours, reducedMotion } from '../config/look';
import { PAGE_COUNT } from '../config/story';
import { canBuy, stallStage } from '../core/economy';
import { upgradeIds } from '../config/upgrades';
import { stationFor } from '../core/stations';
import { giftWaiting, takeGift } from '../core/story';
import { Button, MuteButton } from '../entities/Button';
import { fit, ink, label } from '../entities/label';
import { loadStation, Scenery } from '../entities/Scenery';
import { sounds } from '../services/audio';
import { today } from '../services/day';
import { nextLanguage, t } from '../services/i18n';
import { progress, save } from '../services/progress';
import { onConfirm, onResize, panel } from './screen';

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  preload(): void {
    loadStation(this, stationFor(progress.train));
  }

  create(): void {
    const station = stationFor(progress.train);
    const calm = reducedMotion();
    sounds.playStation(station.id);
    const scenery = new Scenery(this, station);
    const isNew = progress.train === 1;

    const name = label(this, 0, 0, t('title'), 128, colours.gold);
    const stall = this.add.image(0, 0, `stall-${stallStage(progress.upgrades)}`).setOrigin(0.5, 1);
    const meera = this.add.container(0, 0, [
      this.add.image(0, 0, 'person-meera').setOrigin(0.5, 222 / 244),
      this.add.image(0, 0, 'face-happy').setOrigin(0.5, 222 / 244),
    ]);
    const play = new Button(this, 0, 0, { width: 380, height: 112, text: t('play'), textSize: 64, onPress: () => this.play() });
    const small = this.smallButtons();
    const mute = new MuteButton(this, 0, 56);
    const language = new Button(this, 0, 56, {
      width: 190,
      height: 80,
      text: t('language'),
      textSize: 34,
      colour: 'plain',
      onPress: () => void nextLanguage().then(() => this.scene.restart()),
    });
    const where = isNew
      ? this.introCard()
      : this.add.container(0, 0, [
          panel(this, 640, 76),
          fit(ink(this, 0, 0, `${t(station.id)} · ${t('train', { n: progress.train })}`, 38), 400),
        ]);

    onResize(this, (width, height) => {
      const middle = width / 2;
      // Everything below the title moves together, so tall and wide screens keep the same shape.
      const ground = Math.min(height * 0.62, height - 380);
      scenery.layOut(width, height, ground - 70);
      name.setPosition(middle, Math.max(170, ground - 510));
      const size = Math.min(1, (ground - name.y - 60) / 416);
      stall.setPosition(middle - 40, ground + 14).setScale(size / ART_SCALE);
      meera.setPosition(middle + 235 * size, ground + 14).setScale((size * 0.95) / ART_SCALE);
      where.setPosition(middle, ground + (isNew ? 88 : 64));
      play.setPosition(middle, ground + (isNew ? 232 : 182));
      small.setPosition(middle, ground + 311);
      mute.setX(width - 56);
      language.setX(116);
    });
    if (!calm) this.tweens.add({ targets: name, scale: 1.03, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    onConfirm(this, () => this.play());
  }

  private introCard(): Phaser.GameObjects.Container {
    const words = ink(this, 0, 0, t('intro'), 27, 620);
    // Longer translations shrink to stay on the card.
    words.setScale(Math.min(1, 130 / words.height));
    return this.add.container(0, 0, [panel(this, 670, 126), words]);
  }

  /** Stall, book, and the daily visitor's gift. Hidden until they mean something. */
  private smallButtons(): Phaser.GameObjects.Container {
    const row = this.add.container();
    if (progress.train === 1) return row;
    const buttons: { icon: string; dot: boolean; onPress: () => void }[] = [
      { icon: 'icon-stall', dot: upgradeIds.some((id) => canBuy(progress, id)), onPress: () => this.scene.start('Shop', { next: 'Title' }) },
    ];
    if (progress.pages > 0) buttons.push({ icon: 'icon-book', dot: false, onPress: () => this.openBook() });
    if (giftWaiting(progress, today())) buttons.push({ icon: 'icon-gift', dot: true, onPress: () => this.openGift() });
    buttons.forEach(({ icon, dot, onPress }, i) => {
      const x = (i - (buttons.length - 1) / 2) * 140;
      row.add(new Button(this, x, 0, { width: 112, height: 100, icon, colour: 'plain', onPress }));
      if (dot) row.add(this.add.circle(x + 50, -46, 15, colours.red).setStrokeStyle(5, colours.ink));
    });
    return row;
  }

  private openBook(): void {
    this.scene.start('Book', { page: Math.min(progress.pages, PAGE_COUNT), next: 'Title' });
  }

  private openGift(): void {
    const coins = takeGift(progress, today());
    if (coins === 0) return;
    save();
    sounds.bought();
    const { width, height } = this.scale.gameSize;
    const card = this.add.container(width / 2, height / 2, [
      panel(this, 460, 380),
      this.add.image(-90, 60, 'person-grandmother').setScale(1 / ART_SCALE),
      this.add.image(-90, 60, 'face-happy').setScale(1 / ART_SCALE),
      this.add.image(110, 10, 'icon-gift').setScale(1.6 / ART_SCALE),
      fit(ink(this, 0, -140, t('gift'), 44), 400),
      label(this, 110, 120, `+${coins}`, 58, colours.gold),
    ]);
    card.setDepth(5);
    this.time.delayedCall(1900, () => this.scene.restart());
  }

  private play(): void {
    this.scene.start('Play');
  }
}
