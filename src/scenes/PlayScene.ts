import Phaser from 'phaser';
import { balance } from '../config/balance';
import { colours, FONT } from '../config/look';
import type { PourResult } from '../core/scoring';
import { Stall, type StallEvent } from '../core/stall';
import { GlassView, levelToY } from '../entities/GlassView';
import { Kettle } from '../entities/Kettle';
import { Passenger, type Mood } from '../entities/Passenger';
import { Audio } from '../services/audio';
import { t } from '../services/i18n';
import { computeLayout, type Layout } from './layout';

const DEPTH = { passenger: 1, train: 2, glass: 3, kettle: 4, effects: 6, hud: 8 };
const MOODS: Record<PourResult, Mood> = {
  perfect: 'happy',
  good: 'calm',
  short: 'waiting',
  over: 'meh',
  spill: 'shocked',
};
const DOT = 'dot';

export class PlayScene extends Phaser.Scene {
  private stall!: Stall;
  private layout!: Layout;
  private readonly sounds = new Audio();
  private calm = false;

  private backdrop!: Phaser.GameObjects.Graphics;
  private train!: Phaser.GameObjects.Graphics;
  private passengers: Passenger[] = [];
  private glasses: GlassView[] = [];
  private kettle!: Kettle;
  private hint!: Phaser.GameObjects.Graphics;
  private hasPoured = false;

  private coin!: Phaser.GameObjects.Arc;
  private coinText!: Phaser.GameObjects.Text;
  private streakText!: Phaser.GameObjects.Text;
  private mute!: Phaser.GameObjects.Container;
  private muteIcon!: Phaser.GameObjects.Graphics;

  private steam!: Phaser.GameObjects.Particles.ParticleEmitter;
  private drops!: Phaser.GameObjects.Particles.ParticleEmitter;
  private sparks!: Phaser.GameObjects.Particles.ParticleEmitter;
  private steamWait = 0;
  private dropWait = 0;

  constructor() {
    super('Play');
  }

  create(): void {
    this.stall = new Stall();
    this.calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.backdrop = this.add.graphics();
    this.train = this.add.graphics().setDepth(DEPTH.train);
    this.passengers = this.stall.windows.map(() => new Passenger(this).setDepth(DEPTH.passenger));
    this.glasses = this.stall.windows.map(() => new GlassView(this).setDepth(DEPTH.glass));
    this.kettle = new Kettle(this);
    this.kettle.setLayers(DEPTH.kettle);
    this.hint = this.add.graphics().setDepth(DEPTH.effects);
    this.createParticles();
    this.createHud();
    this.applyLayout();
    this.bindInput();
    if (import.meta.env.MODE !== 'production') {
      Object.assign(window, { chaiRush: { stall: this.stall, columnX: (c: number) => this.layout.columnX(c) } });
    }
  }

  override update(time: number, delta: number): void {
    for (const event of this.stall.update(delta / 1000)) this.react(event);

    const pouringColumn = this.stall.pouringColumn;
    this.stall.windows.forEach((window, column) => {
      this.glasses[column]?.draw(window.glass, pouringColumn === column, time, delta);
    });

    const pouring = pouringColumn !== null;
    this.kettle.move(this.layout.columnX(this.stall.kettle), this.layout.spoutY, pouring, delta);
    const under = this.stall.windows[Math.round(this.stall.kettle)];
    const surfaceY = this.layout.glassBottom + levelToY(under?.glass.level ?? 0);
    this.kettle.pour(pouring, surfaceY, time, delta);

    if (pouring && under) {
      this.sounds.setPourLevel(under.glass.level);
      this.dropWait -= delta;
      if (this.dropWait <= 0) {
        this.dropWait = 50;
        this.drops.emitParticleAt(this.kettle.x, surfaceY, 1);
      }
    }
    this.emitSteam(delta);
    this.drawHint(time);
  }

  // Input

  private bindInput(): void {
    this.input.on(Phaser.Input.Events.POINTER_DOWN, (pointer: Phaser.Input.Pointer, over: unknown[]) => {
      this.sounds.unlock();
      if (over.length === 0) this.stall.press(`pointer${pointer.id}`, this.layout.columnAt(pointer.x));
    });
    const lift = (pointer: Phaser.Input.Pointer) => {
      // Touch screens only allow sound once a touch has ended, so try again here.
      this.sounds.unlock();
      this.stall.release(`pointer${pointer.id}`);
    };
    this.input.on(Phaser.Input.Events.POINTER_UP, lift);
    this.input.on(Phaser.Input.Events.POINTER_UP_OUTSIDE, lift);

    ['ONE', 'TWO', 'THREE'].forEach((name, column) => {
      const key = this.input.keyboard?.addKey(name);
      key?.on(Phaser.Input.Keyboard.Events.DOWN, () => {
        this.sounds.unlock();
        this.stall.press(name, column);
      });
      key?.on(Phaser.Input.Keyboard.Events.UP, () => this.stall.release(name));
    });

    const interrupt = () => this.stall.cancel();
    const visibility = () => {
      interrupt();
      if (document.hidden) {
        this.sounds.stopPour();
        this.sounds.suspend();
      } else {
        this.sounds.unlock();
      }
    };
    const resize = () => this.applyLayout();
    window.addEventListener('blur', interrupt);
    window.addEventListener('touchcancel', interrupt, true);
    document.addEventListener('visibilitychange', visibility);
    this.scale.on(Phaser.Scale.Events.RESIZE, resize);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      window.removeEventListener('blur', interrupt);
      window.removeEventListener('touchcancel', interrupt, true);
      document.removeEventListener('visibilitychange', visibility);
      this.scale.off(Phaser.Scale.Events.RESIZE, resize);
    });
  }

  // Reactions

  private react(event: StallEvent): void {
    switch (event.type) {
      case 'arrived':
        this.arrive(event.column);
        break;
      case 'pourStarted':
        this.hasPoured = true;
        this.sounds.startPour(this.stall.windows[event.column]?.glass.level ?? 0);
        break;
      case 'pourStopped':
        this.sounds.stopPour();
        break;
      case 'judged':
        this.showResult(event.column, event.result, event.pay, event.streak);
        break;
    }
  }

  private showResult(column: number, result: PourResult, pay: number, streak: number): void {
    const glass = this.glasses[column];
    const passenger = this.passengers[column];
    if (!glass || !passenger) return;
    const x = this.layout.columnX(column);
    const level = this.stall.windows[column]?.glass.level ?? 0;
    const surfaceY = this.layout.glassBottom + levelToY(level);

    this.sounds.result(result, streak);
    passenger.setMood(MOODS[result]);
    this.popText(x, result);
    this.streakText.setText(streak > 1 ? `★ ${streak}` : '');

    if (result === 'short') {
      this.tweens.add({ targets: glass, x: x + 7, duration: 45, yoyo: true, repeat: 2 });
      return;
    }
    if (result === 'spill') {
      this.drops.explode(26, x, surfaceY);
      this.shake(150, 0.006);
      this.tweens.add({ targets: glass, alpha: 0, y: glass.y + 30, delay: 250, duration: 250 });
    } else {
      this.serve(glass, passenger);
    }
    if (result === 'perfect') {
      this.sparks.explode(18, x, surfaceY);
      this.shake(90, 0.003);
      if (!this.calm) this.tweens.add({ targets: this.streakText, scale: { from: 1.4, to: 1 }, duration: 200 });
    }
    if (pay > 0) this.payCoins(x, pay);
    this.tweens.add({ targets: passenger, alpha: 0, delay: 650, duration: 200 });
  }

  /** The glass goes to the passenger by itself. */
  private serve(glass: GlassView, passenger: Passenger): void {
    this.tweens.add({
      targets: glass,
      y: passenger.y + 14,
      scale: 0.5,
      duration: 260,
      ease: 'Cubic.easeInOut',
      onComplete: () => {
        this.tweens.add({ targets: glass, alpha: 0, delay: 390, duration: 200 });
        if (!this.calm) {
          this.tweens.add({ targets: passenger, y: passenger.y - 14, duration: 110, yoyo: true, ease: 'Quad.easeOut' });
        }
      },
    });
  }

  private arrive(column: number): void {
    const glass = this.glasses[column];
    const passenger = this.passengers[column];
    if (!glass || !passenger) return;
    this.placeColumn(column);
    glass.reset();
    passenger.setMood('waiting');
    const duration = balance.window.arriveTime * 1000;
    const home = passenger.y;
    this.tweens.add({ targets: passenger, y: { from: home + 50, to: home }, alpha: { from: 0, to: 1 }, duration });
    this.tweens.add({ targets: glass, scale: { from: 0.8, to: 1 }, alpha: { from: 0, to: 1 }, duration });
  }

  private popText(x: number, result: PourResult): void {
    const strong = result === 'perfect';
    const colour = strong ? colours.gold : result === 'over' || result === 'spill' ? colours.bad : colours.light;
    const text = this.label(x, this.layout.windowTop + 44, t(result), strong ? 58 : 44)
      .setOrigin(0.5)
      .setColor(css(colour))
      .setDepth(DEPTH.effects);
    if (!this.calm) this.tweens.add({ targets: text, scale: { from: 0.5, to: 1 }, duration: 180, ease: 'Back.easeOut' });
    this.tweens.add({
      targets: text,
      y: text.y - (this.calm ? 0 : 40),
      alpha: 0,
      delay: 480,
      duration: 320,
      onComplete: () => text.destroy(),
    });
  }

  private payCoins(x: number, pay: number): void {
    const tip = this.label(x, this.layout.glassBottom - 90, `+${pay}`, 52)
      .setOrigin(0.5)
      .setColor(css(colours.gold))
      .setDepth(DEPTH.effects);
    const total = this.stall.coins;
    this.tweens.add({ targets: tip, y: tip.y - 50, duration: 260, ease: 'Quad.easeOut' });
    this.tweens.add({
      targets: tip,
      x: this.coinText.x + 20,
      y: this.coinText.y,
      scale: 0.5,
      delay: 380,
      duration: 330,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        tip.destroy();
        this.coinText.setText(String(total));
        if (!this.calm) this.tweens.add({ targets: this.coin, scale: { from: 1.35, to: 1 }, duration: 180 });
      },
    });
  }

  private shake(duration: number, strength: number): void {
    if (!this.calm) this.cameras.main.shake(duration, strength);
  }

  // Effects

  private createParticles(): void {
    const dot = this.make.graphics({}, false);
    dot.fillStyle(0xffffff).fillCircle(16, 16, 16).generateTexture(DOT, 32, 32);
    dot.destroy();
    this.steam = this.add
      .particles(0, 0, DOT, {
        emitting: false,
        speedX: { min: -14, max: 14 },
        speedY: { min: -70, max: -40 },
        lifespan: { min: 900, max: 1400 },
        scale: { start: 0.35, end: 1.3 },
        alpha: { start: 0.2, end: 0 },
      })
      .setDepth(DEPTH.effects);
    this.drops = this.add
      .particles(0, 0, DOT, {
        emitting: false,
        speed: { min: 90, max: 260 },
        angle: { min: 215, max: 325 },
        gravityY: 900,
        lifespan: { min: 250, max: 520 },
        scale: { start: 0.24, end: 0.08 },
        tint: [colours.tea, colours.teaLight, colours.foam],
      })
      .setDepth(DEPTH.effects);
    this.sparks = this.add
      .particles(0, 0, DOT, {
        emitting: false,
        speed: { min: 140, max: 340 },
        lifespan: { min: 300, max: 600 },
        scale: { start: 0.35, end: 0 },
        tint: [colours.gold, colours.light],
      })
      .setDepth(DEPTH.effects);
  }

  private emitSteam(delta: number): void {
    this.steamWait -= delta;
    if (this.steamWait > 0) return;
    this.steamWait = 160;
    this.stall.windows.forEach((window, column) => {
      const { level } = window.glass;
      if (window.phase !== 'waiting' || level < 0.1) return;
      const x = this.layout.columnX(column) + Phaser.Math.Between(-35, 35);
      this.steam.emitParticleAt(x, this.layout.glassBottom + levelToY(level), 1);
    });
  }

  /** A pulsing thumb spot under the kettle, only until the first pour. */
  private drawHint(time: number): void {
    const g = this.hint.clear();
    if (this.hasPoured) return;
    const x = this.layout.columnX(Math.floor(balance.window.count / 2));
    const y = this.layout.glassBottom + 95;
    const wave = this.calm ? 0.4 : (time / 1100) % 1;
    g.lineStyle(6, colours.light, 1 - wave).strokeCircle(x, y, 32 + wave * 34);
    g.fillStyle(colours.light, 0.95).fillCircle(x, y, 28);
  }

  // Screen

  private createHud(): void {
    this.coin = this.add.circle(48, 50, 22, colours.gold).setStrokeStyle(5, colours.ink, 0.4).setDepth(DEPTH.hud);
    this.coinText = this.label(82, 50, '0', 46).setOrigin(0, 0.5).setDepth(DEPTH.hud);
    this.streakText = this.label(0, 50, '', 46).setOrigin(0.5).setColor(css(colours.gold)).setDepth(DEPTH.hud);
    this.muteIcon = this.add.graphics();
    this.mute = this.add
      .container(0, 50, [this.muteIcon])
      .setSize(92, 92)
      .setInteractive({ useHandCursor: true })
      .setDepth(DEPTH.hud);
    this.mute.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
      this.sounds.setMuted(!this.sounds.muted);
      this.drawMute();
    });
    this.drawMute();
  }

  private drawMute(): void {
    const g = this.muteIcon.clear();
    g.fillStyle(colours.ink, 0.35).fillCircle(0, 0, 36);
    g.fillStyle(colours.light).fillRect(-20, -8, 12, 16).fillTriangle(-16, 0, 2, -18, 2, 18);
    g.lineStyle(5, colours.light);
    if (this.sounds.muted) {
      g.lineBetween(9, -8, 23, 8).lineBetween(23, -8, 9, 8);
    } else {
      g.beginPath().arc(4, 0, 10, -0.9, 0.9).strokePath();
      g.beginPath().arc(4, 0, 19, -0.9, 0.9).strokePath();
    }
  }

  private label(x: number, y: number, text: string, size: number): Phaser.GameObjects.Text {
    return this.add
      .text(x, y, text, { fontFamily: FONT, fontSize: size, fontStyle: '700', color: css(colours.light) })
      .setStroke(css(colours.ink), 8);
  }

  private applyLayout(): void {
    const { width, height } = this.scale.gameSize;
    if (this.layout?.width === width && this.layout.height === height) return;
    this.layout = computeLayout(width, height);
    this.streakText.setX(width / 2);
    this.mute.setX(width - 56);
    this.drawScenery();
    this.passengers.forEach((_, column) => this.placeColumn(column));
  }

  /** Puts a passenger and glass at rest, ending any movement still running. */
  private placeColumn(column: number): void {
    const { layout } = this;
    const passenger = this.passengers[column];
    const glass = this.glasses[column];
    if (!passenger || !glass) return;
    this.tweens.killTweensOf([passenger, glass]);
    const shown = this.stall.windows[column]?.phase === 'empty' ? 0 : 1;
    const x = layout.columnX(column);
    passenger.setPosition(x, layout.windowTop + layout.windowHeight).setAlpha(shown);
    glass.setPosition(x, layout.glassBottom).setScale(1).setAlpha(shown);
  }

  private drawScenery(): void {
    const { width, height, windowTop, windowHeight, windowWidth, glassBottom, columnX } = this.layout;
    const columns = this.stall.windows.map((_, column) => columnX(column));
    const sill = windowTop + windowHeight;

    const back = this.backdrop.clear();
    back.fillStyle(colours.sky).fillRect(0, 0, width, height);
    back.fillStyle(colours.train).fillRect(0, windowTop - 40, width, windowHeight + 110);
    back.fillStyle(colours.counter).fillRect(0, glassBottom - 34, width, height);
    back.fillStyle(colours.counterTop).fillRect(0, glassBottom - 34, width, 56);
    for (const x of columns) {
      back.fillStyle(colours.windowBack).fillRoundedRect(x - windowWidth / 2, windowTop, windowWidth, windowHeight, 22);
    }

    // In front of the passengers, so they sit inside the train.
    const front = this.train.clear();
    front.fillStyle(colours.train).fillRect(0, sill, width, 70);
    front.fillStyle(colours.trainTrim).fillRect(0, sill + 30, width, 14);
    for (const x of columns) {
      front.lineStyle(8, colours.trainTrim).strokeRoundedRect(x - windowWidth / 2, windowTop, windowWidth, windowHeight, 22);
      front.fillStyle(colours.kettle).fillRoundedRect(x - windowWidth / 2 - 8, sill - 8, windowWidth + 16, 18, 6);
    }
  }
}

function css(colour: number): string {
  return `#${colour.toString(16).padStart(6, '0')}`;
}
