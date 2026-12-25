import Phaser from 'phaser';
import { colours } from '../config/look';
import type { Quality } from '../core/ride';
import { Button, MuteButton } from '../entities/Button';
import { drawSmallGlass } from '../entities/glass';
import { fit, ink, label } from '../entities/label';
import { track } from '../services/analytics';
import { today } from '../services/day';
import { t } from '../services/i18n';
import { progress, save } from '../services/progress';
import { onConfirm, onResize, panel, wall } from './screen';

interface Data {
  served: (Quality | 'stolen')[];
  total: number;
}

const SIGNS: Record<Quality | 'stolen', string> = { just: '🌼', perfect: '🥛', good: '🍵', untidy: '💧', stolen: '🐒' };
const TINTS: Record<Quality | 'stolen', number> = {
  just: colours.gold,
  perfect: 0xffe9a8,
  good: colours.light,
  untidy: 0x9fc4dc,
  stolen: 0xc99a6a,
};

/** The result of today's train, to keep or to share. */
export class DailyScene extends Phaser.Scene {
  constructor() {
    super('Daily');
  }

  create({ served, total }: Data): void {
    const date = today();
    const row = served.map((quality) => SIGNS[quality]).join('') + '·'.repeat(Math.max(0, total - served.length));
    const clean = served.filter((quality) => quality === 'just' || quality === 'perfect').length;
    // The first try is the one that counts.
    if (progress.daily?.date !== date) {
      progress.daily = { date, result: row };
      save();
      track('daily_done', { home: clean });
    }
    const back = this.add.image(0, 0, '__DEFAULT');
    const title = fit(label(this, 0, 0, t('daily'), 60, colours.gold), 640);
    const card = this.add.container(0, 0, [panel(this, 660, 360)]);
    for (let i = 0; i < total; i++) {
      const quality = served[i];
      const g = this.add.graphics({ x: (i - (total - 1) / 2) * 74, y: 6 });
      if (quality) g.fillStyle(TINTS[quality]).fillCircle(0, -36, 34).lineStyle(4, colours.ink).strokeCircle(0, -36, 34);
      card.add(g);
      const glass = this.add.graphics({ x: g.x, y: -4 }).setScale(0.3).setAlpha(quality ? 1 : 0.35);
      drawSmallGlass(glass, 'plain', { level: quality ? 0.7 : 0, bold: true });
      card.add(glass);
    }
    card.add(ink(this, 0, 96, t('dailyResult', { n: clean, total }), 40, 600));
    const said = ink(this, 0, -132, '', 30);
    card.add(said);
    const text = `${t('title')} · ${date}\n${row}\n${location.href.split(/[?#]/)[0] ?? ''}`;
    const share = new Button(this, 0, 0, {
      width: 420,
      height: 108,
      text: t('copy'),
      colour: 'green',
      onPress: () => {
        void this.copy(text).then((ok) => said.setText(t(ok ? 'copied' : 'notCopied')));
      },
    });
    const done = new Button(this, 0, 0, { width: 300, height: 96, text: t('done'), colour: 'red', onPress: () => this.scene.start('Title') });
    const mute = new MuteButton(this, 0, 56);
    onResize(this, (width, height) => {
      wall(this, back, width, height);
      const middle = height / 2 - 60;
      title.setPosition(width / 2, middle - 250);
      card.setPosition(width / 2, middle);
      share.setPosition(width / 2, middle + 262);
      done.setPosition(width / 2, middle + 384);
      mute.setX(width - 56);
    });
    onConfirm(this, () => this.scene.start('Title'));
  }

  private async copy(text: string): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  }
}
