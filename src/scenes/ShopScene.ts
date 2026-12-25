import Phaser from 'phaser';
import { ART_SCALE, colours, reducedMotion } from '../config/look';
import { MAX_LEVEL, upgradeIds, type UpgradeId } from '../config/upgrades';
import { buy, costOf, stallStage } from '../core/economy';
import { stationFor } from '../core/stations';
import { Button, MuteButton } from '../entities/Button';
import { fit, ink, label } from '../entities/label';
import { loadStation, Scenery } from '../entities/Scenery';
import { track } from '../services/analytics';
import { sounds } from '../services/audio';
import { t } from '../services/i18n';
import { progress, save } from '../services/progress';
import { onConfirm, onResize, panel } from './screen';

const ROW = 104;
const WIDTH = 690;

/** The tea stall: buy upgrades and watch it grow. */
export class ShopScene extends Phaser.Scene {
  private next = 'Title';
  private rows!: Phaser.GameObjects.Container;
  private coins!: Phaser.GameObjects.Text;
  private stall!: Phaser.GameObjects.Image;

  constructor() {
    super('Shop');
  }

  init(data: { next?: string }): void {
    this.next = data.next ?? 'Title';
  }

  preload(): void {
    loadStation(this, stationFor(progress.train));
  }

  create(): void {
    const station = stationFor(progress.train);
    sounds.playStation(station.id);
    const scenery = new Scenery(this, station);
    this.stall = this.add.image(0, 0, `stall-${stallStage(progress.upgrades)}`).setOrigin(0.5, 1);
    const coin = this.add.image(48, 52, 'coin').setScale(1 / ART_SCALE);
    this.coins = label(this, 78, 52, String(progress.coins), 46).setOrigin(0, 0.5);
    const mute = new MuteButton(this, 0, 52);
    this.rows = this.add.container();
    this.drawRows();
    const done = new Button(this, 0, 0, { width: 330, height: 92, text: t('done'), onPress: () => this.leave() });

    onResize(this, (width, height) => {
      const listHeight = ROW * upgradeIds.length + 24;
      const spare = height - listHeight - 130;
      const ground = Math.min(spare, 60 + 416 + (spare - 476) / 2);
      const size = Math.min(1, (ground - 30) / 416);
      scenery.layOut(width, height, ground - 40);
      this.stall.setPosition(width / 2, ground).setScale(size / ART_SCALE);
      this.rows.setPosition(width / 2, height - 125 - listHeight / 2);
      done.setPosition(width / 2, height - 62);
      mute.setX(width - 56);
      coin.setVisible(true);
    });
    onConfirm(this, () => this.leave());
  }

  private drawRows(): void {
    this.rows.removeAll(true);
    this.rows.add(panel(this, WIDTH, ROW * upgradeIds.length + 12));
    upgradeIds.forEach((id, i) => this.drawRow(id, (i - (upgradeIds.length - 1) / 2) * ROW));
  }

  private drawRow(id: UpgradeId, y: number): void {
    const level = progress.upgrades[id];
    const cost = costOf(id, level);
    const left = -WIDTH / 2;
    if (id === 'helper') {
      const face = (key: string) => this.add.image(left + 62, y + 34, key).setOrigin(0.5, 222 / 244).setScale(0.4 / ART_SCALE);
      this.rows.add([face('person-ravi'), face('face-calm')]);
    } else {
      this.rows.add(this.add.image(left + 62, y, `icon-${id}`).setScale(0.84 / ART_SCALE));
    }
    const name = fit(ink(this, left + 122, y - 25, t(id === 'helper' ? 'helperName' : id), 34), 330).setOrigin(0, 0.5);
    const info = fit(ink(this, left + 122, y + 7, t(`${id}Info`), 24), 330).setOrigin(0, 0.5).setAlpha(0.8);
    const pips = this.add.graphics();
    for (let i = 0; i < MAX_LEVEL; i++) {
      pips.fillStyle(colours.ink).fillRoundedRect(left + 124 + i * 40, y + 27, 34, 14, 7);
      if (i < level) pips.fillStyle(colours.gold).fillRoundedRect(left + 127 + i * 40, y + 30, 28, 8, 4);
    }
    this.rows.add([name, info, pips]);
    const x = WIDTH / 2 - 112;
    if (cost === null) {
      this.rows.add(fit(ink(this, x, y, t('max'), 36), 180));
      return;
    }
    this.rows.add(
      new Button(this, x, y, {
        width: 186,
        height: 82,
        text: String(cost),
        textSize: 38,
        icon: 'coin',
        colour: progress.coins >= cost ? 'green' : 'faded',
        onPress: () => this.purchase(id),
      }),
    );
  }

  private purchase(id: UpgradeId): void {
    const before = stallStage(progress.upgrades);
    if (!buy(progress, id)) {
      sounds.result('short', 0);
      return;
    }
    save();
    sounds.bought();
    track('upgrade_bought', { upgrade: id, level: progress.upgrades[id] });
    this.coins.setText(String(progress.coins));
    this.drawRows();
    const stage = stallStage(progress.upgrades);
    this.stall.setTexture(`stall-${stage}`);
    if (reducedMotion()) return;
    const size = this.stall.scale;
    const pop = stage > before ? 1.14 : 1.04;
    this.tweens.add({ targets: this.stall, scale: { from: size * pop, to: size }, duration: 320, ease: 'Back.easeOut' });
  }

  private leave(): void {
    this.scene.start(this.next);
  }
}
