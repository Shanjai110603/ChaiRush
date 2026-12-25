import Phaser from 'phaser';
import { colours, css } from '../config/look';
import type { Ride } from '../core/ride';
import { t } from '../services/i18n';
import { fit, label } from './label';

/** Levels before the line when the hand lifts, to allow for the player's reaction. */
const LIFT_EARLY = 0.09;

/** Shows the one control: a hand that holds, and lets go at the line. */
export class TutorialHand extends Phaser.GameObjects.Container {
  private readonly ring: Phaser.GameObjects.Graphics;
  private readonly hand: Phaser.GameObjects.Graphics;
  private readonly word: Phaser.GameObjects.Text;

  constructor(
    scene: Phaser.Scene,
    private readonly calm: boolean,
  ) {
    super(scene);
    this.ring = scene.add.graphics();
    this.hand = scene.add.graphics();
    for (const [colour, grow] of [
      [colours.ink, 6],
      [colours.light, 0],
    ] as const) {
      // Pointing finger with its tip at the origin, then the fist and thumb.
      const g = this.hand.fillStyle(colour);
      g.fillRoundedRect(-14 - grow, -4 - grow, 28 + grow * 2, 80 + grow * 2, 14 + grow);
      g.fillRoundedRect(-18 - grow, 48 - grow, 82 + grow * 2, 66 + grow * 2, 22 + grow);
      g.fillRoundedRect(-42 - grow, 56 - grow, 42 + grow * 2, 28 + grow * 2, 14 + grow);
    }
    this.hand.lineStyle(3, colours.ink);
    for (const x of [18, 34, 50]) this.hand.lineBetween(x, 54, x, 78);
    this.word = label(scene, 92, 56, t('hold'), 58).setOrigin(0, 0.5);
    this.add([this.ring, this.hand, this.word]);
    scene.add.existing(this);
  }

  /** Shown only while the train waits for the player to learn. */
  refresh(ride: Ride, time: number): void {
    const waiting = ride.phase !== 'rolling' || ride.speed < 40;
    this.setVisible(ride.learning && waiting);
    if (!this.visible) return;
    const pouring = ride.phase === 'pouring';
    const lift = pouring && ride.level >= ride.line - LIFT_EARLY;
    fit(this.word.setText(t(lift ? 'letGo' : 'hold')), 260).setColor(css(lift ? colours.gold : colours.light));
    const pressed = pouring ? !lift : this.calm || (time % 1400) / 1400 > 0.35;
    this.hand.y += ((pressed ? 0 : 26) - this.hand.y) * 0.25;
    this.hand.rotation = this.hand.y / 300;
    const g = this.ring.clear();
    if (!pressed) return;
    const wave = this.calm ? 0.3 : (time / 700) % 1;
    g.lineStyle(6, colours.light, 1 - wave).strokeCircle(0, 0, 24 + wave * 40);
  }
}
