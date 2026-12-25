import Phaser from 'phaser';
import { balance } from '../config/balance';
import { colours } from '../config/look';
import type { Signal, TrainRun } from '../core/train';
import { sounds } from '../services/audio';
import { label } from './label';
import { points } from './points';

const LAMPS: readonly { signal: Signal; colour: number }[] = [
  { signal: 'green', colour: colours.green },
  { signal: 'amber', colour: colours.amber },
  { signal: 'red', colour: colours.red },
];
const Y = 50;

/** Coins, Rush cups, the signal and mute, along the top. */
export class Hud extends Phaser.GameObjects.Container {
  private readonly coin: Phaser.GameObjects.Arc;
  private readonly coinText: Phaser.GameObjects.Text;
  private readonly rush: Phaser.GameObjects.Graphics;
  private readonly signal: Phaser.GameObjects.Graphics;
  private readonly mute: Phaser.GameObjects.Container;
  private readonly muteIcon: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, coins: number, private readonly calm: boolean) {
    super(scene);
    this.coin = scene.add.circle(48, Y, 22, colours.gold).setStrokeStyle(5, colours.ink, 0.4);
    this.coinText = label(scene, 82, Y, String(coins), 46).setOrigin(0, 0.5);
    this.rush = scene.add.graphics();
    this.signal = scene.add.graphics();
    this.muteIcon = scene.add.graphics();
    this.mute = scene.add.container(0, Y, [this.muteIcon]).setSize(92, 92).setInteractive({ useHandCursor: true });
    this.mute.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
      sounds.setMuted(!sounds.muted);
      this.drawMute();
    });
    this.drawMute();
    this.add([this.coin, this.coinText, this.rush, this.signal, this.mute]);
    scene.add.existing(this);
  }

  /** Where flying coins land. */
  get coinSpot(): { x: number; y: number } {
    return { x: 100, y: Y };
  }

  layout(width: number): void {
    this.mute.setX(width - 56);
    this.signal.setPosition(width - 190, Y);
    this.rush.setPosition(width / 2 - 42, Y);
  }

  setCoins(coins: number): void {
    this.coinText.setText(String(coins));
    if (!this.calm) this.scene.tweens.add({ targets: this.coin, scale: { from: 1.35, to: 1 }, duration: 180 });
  }

  refresh(run: TrainRun, time: number): void {
    this.drawSignal(run, time);
    this.drawRush(run);
  }

  private drawSignal(run: TrainRun, time: number): void {
    const g = this.signal.clear();
    const current = run.signal;
    g.fillStyle(colours.ink, 0.8).fillRoundedRect(-66, -34, 132, 46, 23);
    LAMPS.forEach(({ signal, colour }, i) => {
      const x = (i - 1) * 40;
      const lit = signal === current;
      const blink = signal === 'red' && run.phase === 'stopped' && !this.calm && Math.floor(time / 250) % 2 === 1;
      g.fillStyle(lit && !blink ? colour : colours.train).fillCircle(x, -11, lit ? 16 : 10);
    });
    const share = run.timeLeft / balance.train.stayTime;
    g.fillStyle(colours.ink, 0.6).fillRoundedRect(-66, 17, 132, 22, 11);
    if (share > 0.02) g.fillStyle(colours.light).fillRoundedRect(-62, 21, Math.max(14, 124 * share), 14, 7);
  }

  /** A cup fills with each Perfect. During Rush they become a bar that runs down. */
  private drawRush(run: TrainRun): void {
    const g = this.rush.clear();
    const { stall } = run;
    if (stall.inRush) {
      g.fillStyle(colours.ink, 0.7).fillRoundedRect(-84, -14, 168, 28, 14);
      const share = stall.rushLeft / balance.rush.duration;
      g.fillStyle(colours.gold).fillRoundedRect(-79, -9, Math.max(18, 158 * share), 18, 9);
      return;
    }
    const needed = stall.difficulty.rushPerfects;
    for (let i = 0; i < needed; i++) {
      const x = (i - (needed - 1) / 2) * 34;
      const cup = points([x - 11, -14], [x - 7, 14], [x + 7, 14], [x + 11, -14]);
      const full = i < stall.rushCharge;
      g.fillStyle(full ? colours.gold : colours.ink, full ? 1 : 0.35).fillPoints(cup, true);
      g.lineStyle(3, colours.light, 0.8).strokePoints(cup, true);
    }
  }

  private drawMute(): void {
    const g = this.muteIcon.clear();
    g.fillStyle(colours.ink, 0.35).fillCircle(0, 0, 36);
    g.fillStyle(colours.light).fillRect(-20, -8, 12, 16).fillTriangle(-16, 0, 2, -18, 2, 18);
    g.lineStyle(5, colours.light);
    if (sounds.muted) {
      g.lineBetween(9, -8, 23, 8).lineBetween(23, -8, 9, 8);
    } else {
      g.beginPath().arc(4, 0, 10, -0.9, 0.9).strokePath();
      g.beginPath().arc(4, 0, 19, -0.9, 0.9).strokePath();
    }
  }
}
