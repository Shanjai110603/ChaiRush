import Phaser from 'phaser';
import { balance } from '../config/balance';
import { colours, reducedMotion } from '../config/look';
import type { SpecialId, Station } from '../config/stations';
import type { PourResult } from '../core/scoring';
import { stallStage } from '../core/economy';
import { rulesFor } from '../core/rules';
import type { Stall } from '../core/stall';
import { specialFor, stationFor } from '../core/stations';
import { TrainRun, type TrainEvent, type TrainPhase } from '../core/train';
import { GlassView, levelToY } from '../entities/GlassView';
import { Hud } from '../entities/Hud';
import { Kettle } from '../entities/Kettle';
import { fit, label } from '../entities/label';
import type { Mood, PassengerView } from '../entities/Passenger';
import { loadStation, Scenery } from '../entities/Scenery';
import { TrainView } from '../entities/TrainView';
import { TutorialHand } from '../entities/TutorialHand';
import { track } from '../services/analytics';
import { sounds } from '../services/audio';
import { t } from '../services/i18n';
import { progress, save } from '../services/progress';
import { computeLayout, type Layout } from './layout';
import { onResize } from './screen';
import type { ResultsData } from './ResultsScene';

const DEPTH = { train: 1, shade: 2, counter: 3, glass: 4, kettle: 5, weather: 7, rush: 8, effects: 9, hud: 10 };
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
const DROP = 'drop';

export class PlayScene extends Phaser.Scene {
  private run!: TrainRun;
  private view!: Layout;
  private calm = false;

  private station!: Station;
  private special: SpecialId | null = null;
  private scenery!: Scenery;
  private counter: Phaser.GameObjects.Image[] = [];
  private shade!: Phaser.GameObjects.Graphics;
  private ravi!: Phaser.GameObjects.Container;
  private startedAt = 0;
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

  preload(): void {
    loadStation(this, stationFor(progress.train));
  }

  create(): void {
    const { train, tutorialDone, upgrades, pages } = progress;
    this.station = stationFor(train);
    this.special = specialFor(train)?.id ?? null;
    this.run = new TrainRun({ rules: rulesFor(train, upgrades, pages), tutorial: !tutorialDone });
    this.calm = reducedMotion();
    this.startedAt = this.time.now;
    sounds.playStation(this.station.id);

    const { drink } = this.station;
    this.scenery = new Scenery(this, this.station);
    this.train = new TrainView(this, this.stall.windows.length, this.station.id, this.special === 'wedding').setDepth(DEPTH.train);
    this.shade = this.add.graphics().setDepth(DEPTH.shade);
    this.addCounter(stallStage(upgrades));
    this.glasses = this.stall.windows.map(() => new GlassView(this, drink).setDepth(DEPTH.glass));
    this.kettle = new Kettle(this, drink);
    this.kettle.setLayers(DEPTH.kettle);
    this.ravi = this.add
      .container(0, 0, [
        this.add.image(0, 0, 'person-ravi').setOrigin(0.5, 0).setScale(0.8 / 1.5),
        this.add.image(0, 0, 'face-happy').setOrigin(0.5, 0).setScale(0.8 / 1.5),
      ])
      .setDepth(DEPTH.kettle)
      .setVisible(false);
    this.rushGlow = this.add.graphics().setDepth(DEPTH.rush).setAlpha(0);
    this.hand = this.stall.tutorial ? new TutorialHand(this, this.calm).setDepth(DEPTH.effects) : null;
    this.createParticles();
    this.hud = new Hud(this, progress.coins, this.calm).setDepth(DEPTH.hud);
    this.stall.windows.forEach((_, column) => this.dressColumn(column));
    onResize(this, (width, height) => this.layOut(width, height));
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
    this.train.updatePatience(stall.windows, view, stall.tutorial || this.run.phase !== 'stopped', time, this.calm);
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
    window.addEventListener('blur', interrupt);
    window.addEventListener('touchcancel', interrupt, true);
    document.addEventListener('visibilitychange', interrupt);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      sounds.stopPour();
      window.removeEventListener('blur', interrupt);
      window.removeEventListener('touchcancel', interrupt, true);
      document.removeEventListener('visibilitychange', interrupt);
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
        save();
        track('tutorial_done', { seconds: Math.round((this.time.now - this.startedAt) / 1000) });
        this.hand?.destroy();
        this.hand = null;
        break;
      case 'monkeyCame':
        this.showMonkey(event.column);
        break;
      case 'shooed':
        this.sendMonkeyOff(event.column, event.reward);
        break;
      case 'stole':
        this.sendMonkeyOff(event.column, -event.coins);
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
    this.announce();
    if (this.calm) return;
    this.train.x = this.view.width + 150;
    this.tweens.add({ targets: this.train, x: 0, duration, ease: 'Cubic.easeOut' });
  }

  /** Names the station and its drink, or what is special about this train. */
  private announce(): void {
    const { id } = this.station;
    const middle = this.view.width / 2;
    const y = this.view.spoutY + 90;
    this.popText(middle, t(this.special ?? id), colours.gold, 80, y, 1300);
    this.popText(middle, this.special ? t(id) : t(`drink-${id}`), colours.light, 50, y + 74, 1300);
  }

  private changePhase(phase: TrainPhase): void {
    switch (phase) {
      case 'stopped':
        this.train.x = 0;
        this.hand?.setVisible(true);
        this.stall.windows.forEach((window, column) => {
          if (window.phase !== 'empty' && window.phase !== 'monkey') this.tweens.add({ targets: this.glasses[column], alpha: 1, duration: 180 });
        });
        break;
      case 'whistling':
        sounds.whistle(true);
        this.tweens.add({ targets: this.rushGlow, alpha: 0, duration: 300 });
        this.stall.windows.forEach((window, column) => {
          if (window.phase !== 'empty' && window.phase !== 'monkey') this.tweens.add({ targets: this.glasses[column], alpha: 0, duration: 300 });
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
      pageFound: run.pageFound,
    };
    track('train_complete', { train: progress.train, served: run.served, perfects: run.stats.perfect });
    progress.coins += this.stall.coins;
    progress.train += 1;
    if (run.pageFound) {
      progress.pages += 1;
      track('page_found', { page: progress.pages });
    }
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
      scale: 0.42,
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
    this.showRavi(x);
    this.serve(glass, passenger);
    this.payCoins(x, pay);
    this.tweens.add({ targets: passenger, alpha: 0, delay: 650, duration: 200 });
  }

  private showRavi(x: number): void {
    const { glassBottom } = this.view;
    this.tweens.killTweensOf(this.ravi);
    this.ravi.setPosition(x, glassBottom + 20).setVisible(true).setAlpha(this.calm ? 0 : 1);
    this.tweens.add({
      targets: this.ravi,
      ...(this.calm ? { alpha: 1 } : { y: glassBottom - 130 }),
      duration: 220,
      hold: 500,
      yoyo: true,
      ease: 'Quad.easeOut',
      onComplete: () => this.ravi.setVisible(false),
    });
  }

  private showMonkey(column: number): void {
    const monkey = this.train.passengers[column];
    if (!monkey) return;
    this.placeColumn(column);
    monkey.become('monkey', '');
    sounds.monkey(false);
    this.popText(this.view.columnX(column), t('monkey'), colours.gold, 50);
    const home = monkey.y;
    this.tweens.add({ targets: monkey, y: { from: home + 120, to: home }, alpha: { from: 0, to: 1 }, duration: 220, ease: 'Back.easeOut' });
  }

  /** Off it goes, with `coins` won or lost. */
  private sendMonkeyOff(column: number, coins: number): void {
    const monkey = this.train.passengers[column];
    const x = this.view.columnX(column);
    sounds.monkey(true);
    this.tweens.add({ targets: monkey, y: this.view.sill + 160, alpha: 0, duration: 260, ease: 'Back.easeIn' });
    if (coins > 0) this.payCoins(x, coins);
    if (coins >= 0) return;
    this.popText(x, String(coins), colours.bad, 52);
    this.hud.setCoins(progress.coins + this.stall.coins);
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
    const { type, look } = window.passenger;
    const { looks } = this.station;
    this.train.passengers[column]?.become(type, looks[Math.floor(look * looks.length)] ?? 'uncle');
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
    y = this.view.windowTop + 24,
    hold = 480,
  ): void {
    // Over a column it stays inside that column. Announcements may use the whole screen.
    const text = fit(label(this, x, y, message, size, colour), hold > 480 ? 680 : 232).setDepth(DEPTH.effects);
    const { scale } = text;
    if (!this.calm) this.tweens.add({ targets: text, scale: { from: scale / 2, to: scale }, duration: 180, ease: 'Back.easeOut' });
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
        tint: [this.station.drink.colour, this.station.drink.light, this.station.drink.foam],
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
    this.createWeather()?.setDepth(DEPTH.weather);
  }

  /** Rain on monsoon trains, a light drizzle in London, petals at a wedding. */
  private createWeather(): Phaser.GameObjects.Particles.ParticleEmitter | null {
    const wet = this.special === 'monsoon';
    if (this.calm) return null;
    if (wet || this.station.drizzle) {
      if (!this.textures.exists(DROP)) {
        const drop = this.make.graphics({}, false);
        drop.fillStyle(colours.rain).fillRoundedRect(0, 0, 4, 34, 2).generateTexture(DROP, 4, 34);
        drop.destroy();
      }
      return this.add.particles(0, 0, DROP, {
        x: { min: 0, max: 2600 },
        y: -40,
        speedY: { min: 900, max: 1200 },
        speedX: -120,
        rotate: 6,
        lifespan: 1700,
        quantity: wet ? 3 : 1,
        frequency: wet ? 28 : 60,
        alpha: wet ? 0.6 : 0.35,
      });
    }
    if (this.special !== 'wedding') return null;
    return this.add.particles(0, 0, DOT, {
      x: { min: 0, max: 2600 },
      y: -20,
      speedY: { min: 70, max: 130 },
      speedX: { min: -30, max: 30 },
      lifespan: 14000,
      frequency: 160,
      scaleX: 0.45,
      scaleY: 0.3,
      rotate: { start: 0, end: 360 },
      tint: [0xff9d2e, 0xff6f91, 0xffc23a],
    });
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

  /** Decorations on the counter grow with the stall. */
  private addCounter(stage: number): void {
    const wide = (key: string) => this.add.image(0, 0, key).setDepth(DEPTH.counter).setScale(1 / 1.5);
    this.counter = [];
    if (stage >= 1) this.counter.push(wide('counter-lights').setOrigin(0.5, 0).setData('drop', 26));
    if (stage >= 2) this.counter.push(wide('counter-flowers').setOrigin(0.5, 0).setData('drop', 18));
    if (stage >= 2) {
      for (const side of [-1, 1]) {
        this.counter.push(wide('counter-pot').setOrigin(0.5, 1).setData({ side, drop: 4 }));
      }
    }
    if (stage >= 3) {
      this.counter.push(this.add.image(0, 0, 'awning').setOrigin(0.5, 0).setDepth(DEPTH.counter).setData('top', true));
    }
  }

  private layOut(width: number, height: number): void {
    this.view = computeLayout(width, height);
    const { rail, glassBottom } = this.view;
    this.hud.layOut(width);
    this.scenery.layOut(width, height, rail, (g) => this.drawCounter(g));
    this.train.layOut(this.view);
    for (const thing of this.counter) {
      if (thing.getData('top')) {
        thing.setPosition(width / 2, -4).setScale(Math.max(1, width / 960) / 1.5, 1 / 1.5);
        continue;
      }
      const side = (thing.getData('side') as number | undefined) ?? 0;
      thing.setPosition(width / 2 + side * Math.min(width / 2 - 40, 420), glassBottom + (thing.getData('drop') as number));
      // Phones have no room beside the glasses, so the pots only show on wider screens.
      if (side) thing.setVisible(width > 900);
    }
    this.drawShade();
    const glow = this.rushGlow.clear();
    for (const [size, alpha] of [
      [70, 0.16],
      [44, 0.26],
      [20, 0.6],
    ] as const) {
      glow.lineStyle(size, colours.gold, alpha).strokeRect(0, 0, width, height);
    }
    this.hand?.setPosition(this.view.columnX((this.stall.windows.length - 1) / 2), glassBottom + 24);
    this.stall.windows.forEach((_, column) => this.placeColumn(column));
  }

  /** Platform edge, and the wooden counter with its station cloth. */
  private drawCounter(g: Phaser.GameObjects.Graphics): void {
    const { width, height, rail, glassBottom } = this.view;
    const { counter, cloth } = this.station;
    const top = glassBottom - 34;
    g.fillStyle(colours.light, 0.5).fillRect(0, rail + 26, width, 10);
    g.fillStyle(colours.ink, 0.1);
    for (let x = (width / 2) % 120; x < width; x += 120) g.fillRect(x, rail + 36, 4, top - rail - 36);
    g.fillStyle(colours.ink).fillRect(0, top - 5, width, height);
    g.fillStyle(colours.woodLight).fillRect(0, top, width, 50);
    g.fillStyle(colours.light, 0.3).fillRect(0, top, width, 8);
    g.fillStyle(colours.ink).fillRect(0, top + 50, width, 5);
    g.fillStyle(counter).fillRect(0, top + 55, width, height);
    // A cloth with a zigzag hem.
    const hem = top + 55 + 46;
    g.fillStyle(cloth[0]).fillRect(0, top + 55, width, 46);
    g.fillStyle(cloth[1]).fillRect(0, top + 72, width, 9);
    for (let x = (width / 2) % 60 - 60; x < width; x += 60) {
      g.fillStyle(cloth[0]).fillTriangle(x, hem - 1, x + 60, hem - 1, x + 30, hem + 30);
      g.fillStyle(cloth[1]).fillCircle(x + 30, hem + 6, 6);
    }
    g.fillStyle(colours.ink, 0.14);
    for (let x = (width / 2) % 150; x < width; x += 150) g.fillRect(x, hem + 34, 5, height);
  }

  /** Lamplight on night trains, and a grey sky in the monsoon. */
  private drawShade(): void {
    const g = this.shade.clear();
    const { width, height, windowTop, columnX } = this.view;
    if (this.special === 'night') {
      // Dark everywhere except the lit windows.
      const tall = 236;
      g.fillStyle(colours.night, 0.55).fillRect(0, 0, width, windowTop).fillRect(0, windowTop + tall, width, height);
      let from = 0;
      this.stall.windows.forEach((_, column) => {
        const x = columnX(column) - 100;
        g.fillStyle(colours.night, 0.55).fillRect(from, windowTop, x - from, tall);
        for (const size of [0, 24, 48]) {
          g.fillStyle(colours.gold, 0.08).fillRoundedRect(x - size / 2, windowTop - size / 2, 200 + size, tall + size, 30);
        }
        from = x + 200;
      });
      g.fillStyle(colours.night, 0.55).fillRect(from, windowTop, width, tall);
    }
    if (this.special === 'monsoon') g.fillStyle(0x4a6078, 0.28).fillRect(0, 0, width, height);
  }

  /** Puts a passenger and glass at rest, ending any movement still running. */
  private placeColumn(column: number): void {
    const { view } = this;
    const passenger = this.train.passengers[column];
    const glass = this.glasses[column];
    const phase = this.stall.windows[column]?.phase;
    if (!passenger || !glass) return;
    this.tweens.killTweensOf([passenger, glass]);
    const x = view.columnX(column);
    passenger.setPosition(x, view.sill).setAlpha(phase === 'empty' ? 0 : 1);
    const hasGlass = this.run.phase === 'stopped' && phase !== 'empty' && phase !== 'monkey';
    glass.setPosition(x, view.glassBottom).setScale(1).setAngle(0).setAlpha(hasGlass ? 1 : 0);
  }
}
