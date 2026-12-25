import Phaser from 'phaser';
import { colours } from '../config/look';
import type { TrainStats } from '../core/train';
import { label } from '../entities/label';
import { points } from '../entities/points';
import { sounds } from '../services/audio';
import { t } from '../services/i18n';

export interface ResultsData {
  train: number;
  stars: number;
  stats: TrainStats;
  earned: number;
}

const PANEL_WIDTH = 600;
const PANEL_HEIGHT = 660;

/** Shown over the empty platform once a train has gone. */
export class ResultsScene extends Phaser.Scene {
  private leaving = false;

  constructor() {
    super('Results');
  }

  create(data: ResultsData): void {
    this.leaving = false;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const panel = this.add.container();
    const g = this.add.graphics();
    g.fillStyle(colours.ink, 0.88).fillRoundedRect(-PANEL_WIDTH / 2, -PANEL_HEIGHT / 2, PANEL_WIDTH, PANEL_HEIGHT, 44);
    panel.add([g, label(this, 0, -272, t('train', { n: data.train }), 48)]);
    this.addStars(panel, data.stars, calm);

    const served = data.stats.perfect + data.stats.good + data.stats.over;
    this.addFigure(panel, -185, served, (icon) => {
      icon.fillStyle(colours.tea).fillPoints(points([-20, -12], [-15, 24], [15, 24], [20, -12]), true);
      icon.lineStyle(5, colours.light);
      icon.strokePoints(points([-23, -28], [-16, 26], [16, 26], [23, -28]), false);
    });
    this.addFigure(panel, 0, data.stats.perfect, (icon) => {
      icon.fillStyle(colours.gold).fillRect(-26, -4, 52, 8).fillTriangle(-20, 0, -38, -13, -38, 13).fillTriangle(20, 0, 38, -13, 38, 13);
    });
    this.addFigure(panel, 185, data.earned, (icon) => {
      icon.fillStyle(colours.gold).fillCircle(0, 0, 25).lineStyle(5, colours.goldTea).strokeCircle(0, 0, 19);
    });
    panel.add(this.nextButton(calm));

    const layout = () => {
      const { width, height } = this.scale.gameSize;
      panel.setPosition(width / 2, height / 2);
    };
    layout();
    this.scale.on(Phaser.Scale.Events.RESIZE, layout);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scale.off(Phaser.Scale.Events.RESIZE, layout));
    if (!calm) this.tweens.add({ targets: panel, alpha: { from: 0, to: 1 }, scale: { from: 0.9, to: 1 }, duration: 220 });
  }

  private addStars(panel: Phaser.GameObjects.Container, stars: number, calm: boolean): void {
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 160;
      const y = i === 1 ? -150 : -130;
      panel.add(this.add.star(x, y, 5, 34, 68).setStrokeStyle(6, colours.kettleShade).setLineJoin('round'));
      if (i >= stars) continue;
      const star = this.add.star(x, y, 5, 34, 68, colours.gold).setStrokeStyle(6, colours.light).setLineJoin('round');
      panel.add(star);
      const delay = 350 + i * 320;
      this.time.delayedCall(delay, () => sounds.star(i));
      if (calm) continue;
      star.setScale(0);
      this.tweens.add({ targets: star, scale: 1, delay, duration: 280, ease: 'Back.easeOut' });
    }
  }

  private addFigure(
    panel: Phaser.GameObjects.Container,
    x: number,
    value: number,
    draw: (icon: Phaser.GameObjects.Graphics) => void,
  ): void {
    const icon = this.add.graphics({ x, y: 15 });
    draw(icon);
    panel.add([icon, label(this, x, 82, String(value), 52)]);
  }

  private nextButton(calm: boolean): Phaser.GameObjects.Container {
    const back = this.add.graphics();
    back.fillStyle(colours.gold).fillRoundedRect(-200, -52, 400, 104, 52);
    const text = label(this, -22, 0, t('next'), 48);
    const arrow = this.add.graphics();
    arrow.fillStyle(colours.ink).fillTriangle(136, -22, 136, 22, 172, 0);
    const button = this.add.container(0, 232, [back, text, arrow]).setSize(400, 104);
    const go = () => {
      if (this.leaving) return;
      this.leaving = true;
      sounds.unlock();
      this.scene.start('Play');
    };
    // A short wait, so a thumb still pouring does not skip the results.
    this.time.delayedCall(500, () => {
      button.setInteractive({ useHandCursor: true }).on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, go);
      for (const key of ['SPACE', 'ENTER']) {
        this.input.keyboard?.addKey(key).on(Phaser.Input.Keyboard.Events.DOWN, go);
      }
    });
    if (!calm) this.tweens.add({ targets: button, scale: 1.04, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    return button;
  }
}
