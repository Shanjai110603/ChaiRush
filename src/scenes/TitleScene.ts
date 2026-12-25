import Phaser from 'phaser';
import { seasonOf, wantsFrom } from '../config/journey';
import { ART_SCALE, colours, reducedMotion } from '../config/look';
import { stallStage } from '../core/stall';
import { Button, MuteButton } from '../entities/Button';
import { fit, ink, label } from '../entities/label';
import type { Figure, Mood } from '../entities/Passenger';
import { Scenery } from '../entities/Scenery';
import { sounds } from '../services/audio';
import { today } from '../services/day';
import { nextLanguage, t } from '../services/i18n';
import { progress } from '../services/progress';
import { onConfirm, onResize, panel } from './screen';

/** Day from which today's train can be played. */
const DAILY_FROM = 5;

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create(): void {
    const isNew = progress.day === 1 && progress.time === 'morning';
    sounds.playBackground(seasonOf(progress.day));
    const scenery = new Scenery(this, progress.day, progress.time);
    const name = label(this, 0, 0, t('title'), 124, colours.gold);
    const under = fit(label(this, 0, 0, t('subtitle'), 46), 620);
    const stall = this.add.image(0, 0, `stall-${stallStage(progress)}`).setOrigin(0.5, 1);
    const old = this.person('grandfather', progress.ended ? 'happy' : progress.notes >= 2 ? 'calm' : 'waiting');
    const meera = this.person('meera', 'happy');
    const mother = progress.ended ? this.person('mother', 'happy') : null;
    const play = new Button(this, 0, 0, { width: 380, height: 112, text: t('play'), textSize: 62, onPress: () => this.play() });
    const small = this.smallButtons();
    const mute = new MuteButton(this, 0, 56);
    const language = new Button(this, 116, 56, {
      width: 190,
      height: 80,
      text: t('language'),
      textSize: 34,
      colour: 'plain',
      onPress: () => void nextLanguage().then(() => this.scene.restart()),
    });
    const where = isNew ? this.introCard() : this.dayCard();

    onResize(this, (width, height) => {
      const middle = width / 2;
      // Everything below the title moves together, so tall and wide screens keep the same shape.
      const ground = Math.min(height * 0.62, height - 380);
      scenery.layOut(width, height, ground - 70);
      name.setPosition(middle, Math.max(158, ground - 530));
      under.setPosition(middle, name.y + 84);
      const size = Math.min(1, (ground - name.y - 116) / 416);
      stall.setPosition(middle, ground + 14).setScale(size / ART_SCALE);
      old.setPosition(middle - 258 * size, ground + 14).setScale((size * 0.9) / ART_SCALE);
      meera.setPosition(middle + 262 * size, ground + 14).setScale((size * 0.9) / ART_SCALE);
      mother?.setPosition(middle + 120 * size, ground + 14).setScale((size * 0.9) / ART_SCALE);
      where.setPosition(middle, ground + (isNew ? 90 : 64));
      play.setPosition(middle, ground + (isNew ? 236 : 182));
      small.setPosition(middle, ground + 311);
      mute.setX(width - 56);
      language.setX(116);
    });
    if (!reducedMotion()) this.tweens.add({ targets: name, scale: 1.03, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    onConfirm(this, () => this.play());
  }

  private person(figure: Figure, mood: Mood): Phaser.GameObjects.Container {
    return this.add.container(0, 0, [
      this.add.image(0, 0, `person-${figure}`).setOrigin(0.5, 222 / 244),
      this.add.image(0, 0, `face-${mood}`).setOrigin(0.5, 222 / 244),
    ]);
  }

  private introCard(): Phaser.GameObjects.Container {
    const words = ink(this, 0, 0, t('intro'), 28, 640);
    // Longer translations shrink to stay on the card.
    words.setScale(Math.min(1, 128 / words.height));
    return this.add.container(0, 0, [panel(this, 700, 130), words]);
  }

  private dayCard(): Phaser.GameObjects.Container {
    const when = `${t('day', { n: progress.day })} · ${t(progress.time)}`;
    return this.add.container(0, 0, [panel(this, 700, 76), fit(ink(this, 0, 0, when, 38), 620)]);
  }

  /** The album, and today's train. Hidden until they mean something. */
  private smallButtons(): Phaser.GameObjects.Container {
    const row = this.add.container();
    if (progress.day === 1) return row;
    const isDaily = progress.day >= DAILY_FROM || progress.ended;
    row.add(new Button(this, isDaily ? -168 : 0, 0, { width: isDaily ? 250 : 300, height: 96, text: t('album'), icon: 'icon-book', textSize: 36, colour: 'plain', onPress: () => this.scene.start('Album', {}) }));
    if (!isDaily) return row;
    row.add(new Button(this, 134, 0, { width: 320, height: 96, text: t('daily'), textSize: 36, colour: 'plain', onPress: () => this.scene.start('Ride', { daily: true }) }));
    if (progress.daily?.date !== today()) row.add(this.add.circle(290, -44, 15, colours.red).setStrokeStyle(5, colours.ink));
    return row;
  }

  private play(): void {
    const plans = progress.time === 'morning' && progress.day >= wantsFrom;
    this.scene.start(plans ? 'Shelf' : 'Ride', {});
  }
}
