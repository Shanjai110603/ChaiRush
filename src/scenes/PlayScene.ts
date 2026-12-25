import Phaser from 'phaser';
import { balance } from '../config/balance';
import { colours } from '../config/look';
import type { PourResult } from '../core/scoring';
import { rulesFor } from '../core/rules';
import type { Stall } from '../core/stall';
import { TrainRun, type TrainEvent, type TrainPhase } from '../core/train';
import { bake } from '../entities/bake';
import { GlassView, levelToY } from '../entities/GlassView';
import { Hud } from '../entities/Hud';
import { Kettle } from '../entities/Kettle';
import { label } from '../entities/label';
import type { Mood, PassengerView } from '../entities/Passenger';
import { TrainView } from '../entities/TrainView';
import { TutorialHand } from '../entities/TutorialHand';
import { sounds } from '../services/audio';
import { t } from '../services/i18n';
import { progress, save } from '../services/progress';
import { computeLayout, type Layout } from './layout';
import type { ResultsData } from './ResultsScene';

const DEPTH = { train: 1, glass: 3, kettle: 4, rush: 6, effects: 7, hud: 8 };
const MOODS: Record<PourResult, Mood> = {
  perfect: 'happy',
  good: 'calm',
  short: 'waiting',
  over: 'meh',
  spill: 'shocked',
};
const TEXT_COLOURS: Record<PourResult, number> = {
  perfect: colours.gold,
  good: colours.light,
  short: colours.light,
  over: colours.bad,
  spill: colours.bad,
};
const DOT = 'dot';

export class PlayScene extends Phaser.Scene {
  private run!: TrainRun;
  private view!: Layout;
  private calm = false;

  private backdrop!: Phaser.GameObjects.Image;
  private train!: TrainView;
  private glasses: GlassView[] = [];
  private kettle!: Kettle;
  private rushGlow!: Phaser.GameObjects.Graphics;
  private hand: TutorialHand | null = null;
  private hud!: Hud;

  private steam!: Phaser.GameObjects.Particles.ParticleEmitter;
  private drops!: Phaser.GameObjects.Particles.ParticleEmitter;
  private sparks!: Phaser.GameObjects.Particles.ParticleEmitter;
  private steamWait = 0;
  private dropWait = 0;

  constructor() {
    super('Play');
  }

  private get stall(): Stall {
    return this.run.stall;
  }

  create(): void {
    this.run = new TrainRun({ rules: rulesFor(progress.train, progress.upgrades), tutorial: !progress.tutorialDone });
    this.calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const count = this.stall.windows.length;
    this.backdrop = this.add.image(0, 0, '__DEFAULT');
    this.train = new TrainView(this, count).setDepth(DEPTH.train);
    this.glasses = this.stall.windows.map(() => new GlassView(this).setDepth(DEPTH.glass));
    this.kettle = new Kettle(this);
    this.kettle.setLayers(DEPTH.kettle);
    this.rushGlow = this.add.graphics().setDepth(DEPTH.rush).setAlpha(0);
    this.hand = this.stall.tutorial ? new TutorialHand(this, this.calm).setDepth(DEPTH.effects) : null;
    this.createParticles();
    this.hud = new Hud(this, progress.coins, this.calm).setDepth(DEPTH.hud);
    this.stall.windows.forEach((_, column) => this.dressColumn(column));
    this.layOut(this.scale.width, this.scale.height);
    this.bindInput();
    this.pullIn();
    if (import.meta.env.MODE !== 'production') {
      Object.assign(window, { chaiRush: { run: this.run, columnX: (c: number) => this.view.columnX(c) } });
    }
  }

  override update(time: number, delta: number): void {
    for (const event of this.run.update(delta / 1000)) this.react(event);

    const { stall, view } = this;
    const pouringColumn = stall.pouringColumn;
    stall.windows.forEach((window, column) => {
      this.glasses[column]?.draw(window.glass, pouringColumn === column, time, delta);
    });

    const pouring = pouringColumn !== null;
    const under = stall.windows[Math.round(stall.kettle)];
    this.kettle.setGolden(stall.inRush || (pouring && under?.glass.golden === true));
    this.kettle.move(view.columnX(stall.kettle), view.spoutY, pouring, delta);
    const surfaceY = view.glassBottom + (under ? levelToY(under.glass.size, under.glass.level) : 0);
    this.kettle.pour(pouring, surfaceY, time, delta);

    if (pouring && under) {
      sounds.setPourLevel(under.glass.level);
      this.dropWait -= delta;
      if (this.dropWait <= 0) {
        this.dropWait = 50;
        this.drops.emitParticleAt(this.kettle.x, surfaceY, 1);
      }
    }
    this.emitSteam(delta);
    this.train.updatePatience(stall.windows, view, stall.tutorial || this.run.phase !== 'stopped', time);
    this.hud.refresh(this.run, time);
    const practice = stall.windows[Math.floor(stall.windows.length / 2)];
    if (this.hand && practice) this.hand.refresh(practice.glass, pouring, time);
  }

  // Input

  private bindInput(): void {
    this.input.on(Phaser.Input.Events.POINTER_DOWN, (pointer: Phaser.Input.Pointer, over: unknown[]) => {
      sounds.unlock();
      if (over.length === 0) this.run.press(`pointer${pointer.id}`, this.view.columnAt(pointer.x));
    });
    const lift = (pointer: Phaser.Input.Pointer) => {
      // Touch screens only allow sound once a touch has ended, so try again here.
      sounds.unlock();
      this.run.release(`pointer${pointer.id}`);
    };
    this.input.on(Phaser.Input.Events.POINTER_UP, lift);
    this.input.on(Phaser.Input.Events.POINTER_UP_OUTSIDE, lift);

    ['ONE', 'TWO', 'THREE'].forEach((name, column) => {
      const key = this.input.keyboard?.addKey(name);
      key?.on(Phaser.Input.Keyboard.Events.DOWN, () => {
        sounds.unlock();
        this.run.press(name, column);
      });
      key?.on(Phaser.Input.Keyboard.Events.UP, () => this.run.release(name));
    });

    const interrupt = () => this.stall.cancel();
    const visibility = () => {
      interrupt();
      if (document.hidden) {
        sounds.stopPour();
        sounds.suspend();
      } else {
        sounds.unlock();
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

  private react(event: TrainEvent): void {
    switch (event.type) {
      case 'phase':
        this.changePhase(event.phase);
        break;
      case 'arrived':
        this.arrive(event.column);
        break;
      case 'pourStarted':
        sounds.startPour(this.stall.windows[event.column]?.glass.level ?? 0);
        break;
      case 'pourStopped':
        sounds.stopPour();
        break;
      case 'judged':
        this.showResult(event.column, event.result, event.pay, event.streak);
        break;
      case 'helped':
        this.showHelp(event.column, event.pay);
        break;
      case 'gaveUp':
        this.giveUp(event.column);
        break;
      case 'retried':
        this.retry(event.column);
        break;
      case 'tutorialDone':
        progress.tutorialDone = true;
        this.hand?.destroy();
        this.hand = null;
        break;
      case 'rushStarted':
        this.startRush();
        break;
      case 'rushEnded':
        this.tweens.add({ targets: this.rushGlow, alpha: 0, duration: 300 });
        break;
    }
  }

  // The train

  private pullIn(): void {
    const duration = balance.train.arriveTime * 1000;
    this.hand?.setVisible(false);
    for (const glass of this.glasses) glass.setAlpha(0);
    sounds.chug(false);
    if (this.calm) return;
    this.train.x = this.view.width + 150;
    this.tweens.add({ targets: this.train, x: 0, duration, ease: 'Cubic.easeOut' });
  }

  private changePhase(phase: TrainPhase): void {
    switch (phase) {
      case 'stopped':
        this.train.x = 0;
        this.hand?.setVisible(true);
        this.stall.windows.forEach((window, column) => {
          if (window.phase !== 'empty') this.tweens.add({ targets: this.glasses[column], alpha: 1, duration: 180 });
        });
        break;
      case 'whistling':
        sounds.whistle(true);
        this.tweens.add({ targets: this.rushGlow, alpha: 0, duration: 300 });
        this.stall.windows.forEach((window, column) => {
          if (window.phase !== 'empty') this.tweens.add({ targets: this.glasses[column], alpha: 0, duration: 300 });
        });
        break;
      case 'leaving':
        sounds.chug(true);
        this.tweens.add({
          targets: this.train,
          ...(this.calm ? { alpha: 0 } : { x: -this.view.width - 150 }),
          duration: balance.train.leaveTime * 1000,
          ease: 'Cubic.easeIn',
        });
        break;
      case 'gone':
        this.finish();
        break;
      case 'arriving':
        break;
    }
  }

  private finish(): void {
    this.train.setVisible(false);
    const { run } = this;
    const results: ResultsData = {
      train: progress.train,
      stars: run.stars,
      stats: { ...run.stats },
      earned: this.stall.coins,
    };
    progress.coins += this.stall.coins;
    progress.train += 1;
    save();
    this.scene.launch('Results', results);
  }

  // Passengers

  private showResult(column: number, result: PourResult, pay: number, streak: number): void {
    const glass = this.glasses[column];
    const passenger = this.train.passengers[column];
    if (!glass || !passenger) return;
    const x = this.view.columnX(column);
    const window = this.stall.windows[column];
    if (!window) return;
    const surfaceY = this.view.glassBottom + levelToY(window.glass.size, window.glass.level);

    sounds.result(result, streak);
    passenger.setMood(MOODS[result]);
    const blessed = window.passenger.type === 'grandmother' && (result === 'perfect' || result === 'good');
    this.popText(x, t(blessed ? 'blessing' : result), TEXT_COLOURS[result], result === 'perfect' ? 54 : 44);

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
    }
    if (pay > 0) this.payCoins(x, pay);
    this.tweens.add({ targets: passenger, alpha: 0, delay: 650, duration: 200 });
  }

  /** The glass goes to the passenger by itself. */
  private serve(glass: GlassView, passenger: PassengerView): void {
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

  /** Ravi serves this one: the glass fills and goes by itself. */
  private showHelp(column: number, pay: number): void {
    const glass = this.glasses[column];
    const passenger = this.train.passengers[column];
    if (!glass || !passenger) return;
    const x = this.view.columnX(column);
    sounds.result('good', 0);
    passenger.setMood('calm');
    this.popText(x, t('helper'), colours.light, 44);
    this.serve(glass, passenger);
    this.payCoins(x, pay);
    this.tweens.add({ targets: passenger, alpha: 0, delay: 650, duration: 200 });
  }

  private giveUp(column: number): void {
    const passenger = this.train.passengers[column];
    sounds.gaveUp();
    passenger?.setMood('sad');
    this.tweens.add({ targets: this.glasses[column], alpha: 0, duration: 250 });
    this.tweens.add({ targets: passenger, alpha: 0, delay: 450, duration: 300 });
  }

  /** The practice glass overflowed. Tip it out and let them go again. */
  private retry(column: number): void {
    const glass = this.glasses[column];
    const x = this.view.columnX(column);
    this.train.passengers[column]?.setMood('shocked');
    sounds.result('spill', 0);
    this.drops.explode(26, x, this.view.glassBottom - 200);
    this.popText(x, t('again'), colours.light, 44);
    if (!this.calm) this.tweens.add({ targets: glass, angle: { from: 0, to: 12 }, duration: 110, yoyo: true });
    this.time.delayedCall(700, () => this.train.passengers[column]?.setMood('waiting'));
  }

  private startRush(): void {
    sounds.rush();
    this.popText(this.view.width / 2, t('rush'), colours.gold, 84, this.view.spoutY - 60, 900);
    this.popText(this.view.width / 2, t('rushHint'), colours.light, 54, this.view.spoutY + 20, 900);
    this.tweens.add({ targets: this.rushGlow, alpha: 1, duration: 200 });
  }

  /** Draws the passenger and glass the rules put in this window. */
  private dressColumn(column: number): void {
    const window = this.stall.windows[column];
    if (!window) return;
    this.train.passengers[column]?.become(window.passenger.type, window.passenger.look);
    this.glasses[column]?.reset(window.glass.size, this.stall.rules.perfectZone);
  }

  private arrive(column: number): void {
    const glass = this.glasses[column];
    const passenger = this.train.passengers[column];
    if (!glass || !passenger) return;
    this.placeColumn(column);
    this.dressColumn(column);
    const duration = balance.window.arriveTime * 1000;
    const home = passenger.y;
    this.tweens.add({ targets: passenger, y: { from: home + 50, to: home }, alpha: { from: 0, to: 1 }, duration });
    this.tweens.add({ targets: glass, scale: { from: 0.8, to: 1 }, alpha: { from: 0, to: 1 }, duration });
  }

  private popText(
    x: number,
    message: string,
    colour: number,
    size: number,
    y = this.view.windowTop + 36,
    hold = 480,
  ): void {
    const text = label(this, x, y, message, size, colour).setDepth(DEPTH.effects);
    if (!this.calm) this.tweens.add({ targets: text, scale: { from: 0.5, to: 1 }, duration: 180, ease: 'Back.easeOut' });
    this.tweens.add({
      targets: text,
      y: y - (this.calm ? 0 : 30),
      alpha: 0,
      delay: hold,
      duration: 320,
      onComplete: () => text.destroy(),
    });
  }

  private payCoins(x: number, pay: number): void {
    const tip = label(this, x, this.view.glassBottom - 90, `+${pay}`, 52, colours.gold).setDepth(DEPTH.effects);
    const total = progress.coins + this.stall.coins;
    this.tweens.add({ targets: tip, y: tip.y - 50, duration: 260, ease: 'Quad.easeOut' });
    this.tweens.add({
      targets: tip,
      ...this.hud.coinSpot,
      scale: 0.5,
      delay: 380,
      duration: 330,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        tip.destroy();
        this.hud.setCoins(total);
      },
    });
  }

  private shake(duration: number, strength: number): void {
    if (!this.calm) this.cameras.main.shake(duration, strength);
  }

  // Effects

  private createParticles(): void {
    // Textures outlive the scene, so this is only needed for the first train.
    if (!this.textures.exists(DOT)) {
      const dot = this.make.graphics({}, false);
      dot.fillStyle(0xffffff).fillCircle(16, 16, 16).generateTexture(DOT, 32, 32);
      dot.destroy();
    }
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
      const { level, size } = window.glass;
      if (window.phase !== 'waiting' || level < 0.1) return;
      const x = this.view.columnX(column) + Phaser.Math.Between(-35, 35);
      this.steam.emitParticleAt(x, this.view.glassBottom + levelToY(size, level), 1);
    });
  }

  // Screen

  private applyLayout(): void {
    const { width, height } = this.scale.gameSize;
    // Refreshes also fire when nothing changed. Laying out again would cut movements short.
    if (width === this.view.width && height === this.view.height) return;
    this.layOut(width, height);
  }

  private layOut(width: number, height: number): void {
    this.view = computeLayout(width, height);
    this.hud.layout(width);
    this.drawScenery();
    this.train.drawCarriage(this.view);
    this.hand?.setPosition(this.view.columnX((this.stall.windows.length - 1) / 2), this.view.glassBottom + 24);
    this.stall.windows.forEach((_, column) => this.placeColumn(column));
  }

  /** Puts a passenger and glass at rest, ending any movement still running. */
  private placeColumn(column: number): void {
    const { view } = this;
    const passenger = this.train.passengers[column];
    const glass = this.glasses[column];
    if (!passenger || !glass) return;
    this.tweens.killTweensOf([passenger, glass]);
    const shown = this.stall.windows[column]?.phase === 'empty' ? 0 : 1;
    const x = view.columnX(column);
    passenger.setPosition(x, view.windowTop + view.windowHeight).setAlpha(shown);
    const atCounter = this.run.phase === 'stopped';
    glass.setPosition(x, view.glassBottom).setScale(1).setAngle(0).setAlpha(atCounter ? shown : 0);
  }

  private drawScenery(): void {
    const { width, height, windowTop, windowHeight, glassBottom } = this.view;
    const rail = windowTop + windowHeight + 98;
    bake(this.backdrop, 'backdrop', width, height, (g) => {
      g.fillStyle(colours.sky).fillRect(0, 0, width, height);
      // Hills, seen when the platform is empty.
      g.fillStyle(colours.windowBack, 0.5);
      g.fillEllipse(width * 0.2, rail, width * 0.9, 360).fillEllipse(width * 0.8, rail, width, 260);
      g.fillStyle(colours.counterTop).fillRect(0, rail, width, height);
      g.fillStyle(colours.trainTrim).fillRect(0, rail, width, 8);
      g.fillStyle(colours.sky).fillRect(0, rail + 24, width, height);
      g.fillStyle(colours.counter).fillRect(0, glassBottom - 34, width, height);
      g.fillStyle(colours.counterTop).fillRect(0, glassBottom - 34, width, 56);
    });

    const glow = this.rushGlow.clear();
    for (const [size, alpha] of [
      [70, 0.12],
      [44, 0.2],
      [20, 0.5],
    ] as const) {
      glow.lineStyle(size, colours.gold, alpha).strokeRect(0, 0, width, height);
    }
  }
}
