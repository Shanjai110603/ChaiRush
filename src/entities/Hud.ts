import Phaser from 'phaser';
import { balance } from '../config/balance';
import { ART_SCALE, colours } from '../config/look';
import type { Signal, TrainRun } from '../core/train';
import { MuteButton } from './Button';
import { label } from './label';

const LAMPS: readonly { signal: Signal; colour: number }[] = [
  { signal: 'green', colour: colours.green },
  { signal: 'amber', colour: colours.amber },
  { signal: 'red', colour: colours.red },
];
const Y = 52;

/** Coins, Rush cups, the signal and mute, along the top. */
export class Hud extends Phaser.GameObjects.Container {
  private readonly coin: Phaser.GameObjects.Image;
  private readonly coinText: Phaser.GameObjects.Text;
  private readonly rush: Phaser.GameObjects.Graphics;
  private readonly signal: Phaser.GameObjects.Graphics;
  private readonly mute: MuteButton;

  constructor(
    scene: Phaser.Scene,
    coins: number,
    private readonly calm: boolean,
  ) {
    super(scene);
    this.coin = scene.add.image(48, Y, 'coin').setScale(1 / ART_SCALE);
    this.coinText = label(scene, 78, Y, String(coins), 46).setOrigin(0, 0.5);
    this.rush = scene.add.graphics();
    this.signal = scene.add.graphics();
    this.mute = new MuteButton(scene, 0, Y);
    this.add([this.coin, this.coinText, this.rush, this.signal, this.mute]);
    scene.add.existing(this);
  }

  /** Where flying coins land. */
  get coinSpot(): { x: number; y: number } {
    return { x: 100, y: Y };
  }

  layOut(width: number): void {
    this.mute.setX(width - 56);
    this.signal.setPosition(width - 190, Y);
    this.rush.setPosition(width / 2 - 26, Y);
  }

  setCoins(coins: number): void {
    this.coinText.setText(String(coins));
    if (this.calm) return;
    const size = 1 / ART_SCALE;
    this.scene.tweens.add({ targets: this.coin, scale: { from: size * 1.35, to: size }, duration: 180 });
  }

  refresh(run: TrainRun, time: number): void {
    this.drawSignal(run, time);
    this.drawRush(run);
  }

  private drawSignal(run: TrainRun, time: number): void {
    const g = this.signal.clear();
    const current = run.signal;
    g.fillStyle(colours.ink).fillRoundedRect(-66, -36, 132, 48, 24);
    LAMPS.forEach(({ signal, colour }, i) => {
      const x = (i - 1) * 40;
      const lit = signal === current;
      const blink = signal === 'red' && run.phase === 'stopped' && !this.calm && Math.floor(time / 250) % 2 === 1;
      g.fillStyle(lit && !blink ? colour : 0x6a5060).fillCircle(x, -12, lit ? 17 : 10);
    });
    const share = run.timeLeft / run.stall.rules.stayTime;
    g.fillStyle(colours.ink).fillRoundedRect(-66, 16, 132, 22, 11);
    if (share > 0.02) g.fillStyle(colours.light).fillRoundedRect(-62, 20, Math.max(14, 124 * share), 14, 7);
  }

  /** A cup fills with each Perfect. During Rush they become a bar that runs down. */
  private drawRush(run: TrainRun): void {
    const g = this.rush.clear();
    const { stall } = run;
    if (stall.inRush) {
      g.fillStyle(colours.ink).fillRoundedRect(-84, -15, 168, 30, 15);
      const share = stall.rushLeft / balance.rush.duration;
      g.fillStyle(colours.gold).fillRoundedRect(-79, -10, Math.max(20, 158 * share), 20, 10);
      return;
    }
    const needed = stall.rules.rushPerfects;
    for (let i = 0; i < needed; i++) {
      const x = (i - (needed - 1) / 2) * 34;
      const cup = [
        new Phaser.Math.Vector2(x - 12, -15),
        new Phaser.Math.Vector2(x - 8, 15),
        new Phaser.Math.Vector2(x + 8, 15),
        new Phaser.Math.Vector2(x + 12, -15),
      ];
      g.fillStyle(i < stall.rushCharge ? colours.gold : colours.light, i < stall.rushCharge ? 1 : 0.55).fillPoints(cup, true);
      g.lineStyle(4, colours.ink).strokePoints(cup, true);
    }
  }
}
