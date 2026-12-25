import Phaser from 'phaser';
import { colours, css } from '../config/look';
import type { Glass } from '../core/pour';
import { t } from '../services/i18n';
import { fit, label } from './label';

/** Levels before the line when the hand lifts, to allow for the player's reaction. */
const LIFT_EARLY = 0.08;

/** Shows the one control, with one or two words to match: a hand that presses, holds, and lifts at the line. */
export class TutorialHand extends Phaser.GameObjects.Container {
  private readonly ring: Phaser.GameObjects.Graphics;
  private readonly hand: Phaser.GameObjects.Graphics;
  private readonly word: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene, private readonly calm: boolean) {
    super(scene);
    this.ring = scene.add.graphics();
    this.hand = scene.add.graphics();
    const g = this.hand;
    for (const [colour, grow] of [
      [colours.ink, 6],
      [colours.light, 0],
    ] as const) {
      // Pointing finger with its tip at the origin, then the fist and thumb.
      g.fillStyle(colour);
      g.fillRoundedRect(-14 - grow, -4 - grow, 28 + grow * 2, 80 + grow * 2, 14 + grow);
      g.fillRoundedRect(-18 - grow, 48 - grow, 82 + grow * 2, 66 + grow * 2, 22 + grow);
      g.fillRoundedRect(-42 - grow, 56 - grow, 42 + grow * 2, 28 + grow * 2, 14 + grow);
    }
    g.lineStyle(3, colours.ink);
    for (const x of [18, 34, 50]) g.lineBetween(x, 54, x, 78);
    this.word = label(scene, 90, 56, t('hold'), 54).setOrigin(0, 0.5);
    this.add([this.ring, this.hand, this.word]);
    scene.add.existing(this);
  }

  refresh(glass: Glass, pouring: boolean, time: number): void {
    // While the player pours, the hand follows them and lifts as the tea reaches the line.
    const beat = (time % 2200) / 2200;
    const lifted = pouring ? glass.level >= glass.target - LIFT_EARLY : !this.calm && (beat < 0.25 || beat > 0.85);
    const word = pouring && lifted ? 'letGo' : 'hold';
    fit(this.word.setText(t(word)), 250).setColor(css(word === 'letGo' ? colours.gold : colours.light));
    const away = lifted ? 26 : 0;
    this.hand.y += (away - this.hand.y) * 0.25;
    this.hand.rotation = this.hand.y / 300;
    const g = this.ring.clear();
    if (lifted) return;
    const wave = this.calm ? 0.3 : (time / 700) % 1;
    g.lineStyle(6, colours.light, 1 - wave).strokeCircle(0, 0, 24 + wave * 40);
  }
}
