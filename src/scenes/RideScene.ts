import Phaser from 'phaser';
import { glassStyles, noteHeights, type GlassKind } from '../config/glasses';
import { liveryOf, seasonOf, type Season } from '../config/journey';
import { colours, reducedMotion } from '../config/look';
import { notesOf } from '../config/music';
import type { LifeId } from '../config/people';
import { ride as numbers } from '../config/ride';
import { dailyRide, eveningRide, finishEvening, finishMorning, isLastEvening, morningRide, type Served } from '../core/day';
import type { Quality, Ride, RideEvent, Rider } from '../core/ride';
import { stallStage } from '../core/stall';
import { bake } from '../entities/bake';
import { Button, MuteButton } from '../entities/Button';
import { cupsStart, drawGlass, drawSmallGlass, glassHeight } from '../entities/glass';
import { Kettle } from '../entities/Kettle';
import { fit, label } from '../entities/label';
import { PassengerView, type Mood } from '../entities/Passenger';
import { loadTrain, Scenery } from '../entities/Scenery';
import { TrainView } from '../entities/TrainView';
import { TutorialHand } from '../entities/TutorialHand';
import { track } from '../services/analytics';
import { sounds } from '../services/audio';
import { today } from '../services/day';
import { t, type TextKey } from '../services/i18n';
import { progress, save } from '../services/progress';
import type { HomeData } from './HomeScene';
import { computeLayout, type Layout } from './layout';
import { onResize } from './screen';

const DEPTH = { friends: 1, train: 2, counter: 4, queue: 5, tray: 6, kettle: 7, weather: 9, glow: 10, effects: 11, hud: 12 };
const DOT = 'dot';
const DROP = 'drop';
const TEXTS: Record<Quality, { key: TextKey; colour: number; size: number; mood: Mood }> = {
  just: { key: 'just', colour: colours.gold, size: 58, mood: 'happy' },
  perfect: { key: 'perfect', colour: colours.gold, size: 52, mood: 'happy' },
  good: { key: 'good', colour: colours.light, size: 44, mood: 'calm' },
  untidy: { key: 'untidy', colour: colours.bad, size: 44, mood: 'shocked' },
};

/** Pieces carried from the morning to the evening of the same day. */
let momentsToday: LifeId[] = [];
let tuneToday: (number | null)[] = [];

/** One train, morning or evening. */
export class RideScene extends Phaser.Scene {
  private ride!: Ride;
  private view!: Layout;
  private daily = false;
  private evening = false;
  private lastEvening = false;
  private season: Season = 'summer';
  private calm = false;
  private startedAt = 0;

  private scenery!: Scenery;
  private train!: TrainView;
  private counter!: Phaser.GameObjects.Image;
  private decorations: Phaser.GameObjects.Image[] = [];
  private friends: PassengerView[] = [];
  private kettle!: Kettle;
  private tray!: Phaser.GameObjects.Graphics;
  private hand!: TutorialHand;
  private queue: Phaser.GameObjects.Graphics[] = [];
  private queueCount!: Phaser.GameObjects.Text;
  private steam!: Phaser.GameObjects.Graphics;
  private glow!: Phaser.GameObjects.Graphics;
  private mist!: Phaser.GameObjects.Graphics;
  private blue: Phaser.GameObjects.Graphics | null = null;
  private blueAt = 0;
  private blueWait = 0;
  private hud!: { mute: MuteButton; title: Phaser.GameObjects.Text; home: Button };

  private puffs!: Phaser.GameObjects.Particles.ParticleEmitter;
  private drops!: Phaser.GameObjects.Particles.ParticleEmitter;
  private sparks!: Phaser.GameObjects.Particles.ParticleEmitter;
  private puffWait = 0;
  /** Ripples settle after pouring. */
  private ripple = 0;
  /** After the last glass the train rolls out of sight by itself. */
  private leaving: { position: number; speed: number; time: number } | null = null;

  private served: Served[] = [];
  private gathered: { rider: Rider; quality: Quality }[] = [];

  constructor() {
    super('Ride');
  }

  init(data: { daily?: boolean }): void {
    this.daily = data.daily === true;
  }

  preload(): void {
    loadTrain(this, this.daily ? 3 : progress.day);
  }

  create(): void {
    const day = this.daily ? 3 : progress.day;
    this.calm = reducedMotion();
    this.startedAt = this.time.now;
    this.evening = !this.daily && progress.time === 'evening';
    this.lastEvening = this.evening && isLastEvening(progress);
    this.season = this.daily ? 'summer' : seasonOf(day);
    this.ride = this.daily ? dailyRide(today()) : this.evening ? eveningRide(progress) : morningRide(progress);
    this.served = [];
    this.gathered = [];
    this.leaving = null;
    this.blue = null;
    this.queue = [];
    if (!this.evening) {
      momentsToday = [];
      tuneToday = [];
    }
    sounds.playBackground(this.season);

    this.scenery = new Scenery(this, day, this.evening ? 'evening' : 'morning');
    const wedding = !this.evening && this.ride.riders.some(({ life }) => life === 'strangers3');
    this.addFriends();
    this.train = new TrainView(this, this.ride, liveryOf(day), wedding || this.lastEvening).setDepth(DEPTH.train);
    this.counter = this.add.image(0, 0, '__DEFAULT').setDepth(DEPTH.counter);
    this.addDecorations(stallStage(progress));
    this.kettle = new Kettle(this).setVisible(!this.evening);
    this.kettle.setLayers(DEPTH.kettle);
    this.tray = this.add.graphics().setDepth(DEPTH.tray);
    this.mist = this.add.graphics().setDepth(DEPTH.weather);
    this.glow = this.add.graphics().setDepth(DEPTH.glow).setAlpha(0);
    this.hand = new TutorialHand(this, this.calm).setDepth(DEPTH.effects).setVisible(false);
    this.createParticles();
    this.createQueue();
    this.createHud(day);
    if (this.lastEvening) this.startBlueGlass();
    onResize(this, (width, height) => this.layOut(width, height));
    this.bindInput();
    sounds.chug(false);
    this.announce(day, wedding);
    if (import.meta.env.MODE !== 'production') Object.assign(window, { chaiRush: { ride: this.ride, progress } });
  }

  override update(time: number, delta: number): void {
    const { ride, view } = this;
    // Letting go can end the ride, so its last events are collected here too.
    for (const event of ride.update(delta / 1000)) this.react(event);
    if (this.leaving) this.rollAway(delta);
    this.train.place(this.leaving?.position ?? ride.position, view.spoutX, view.width);
    if (!this.calm) this.train.sway(this.leaving?.speed ?? ride.speed, ride.caught ?? ride.aim, delta);
    if (!this.calm) this.scenery.drift((this.evening ? 1 : -1) * Math.min(60, Math.max(-20, ride.position * 0.008)));

    const pouring = ride.phase === 'pouring';
    this.ripple += ((pouring ? 1 : 0) - this.ripple) * Math.min(1, delta / 200);
    this.drawHeld(time);
    if (this.evening) this.drawTray(pouring);
    else this.drawPour(pouring, time, delta);
    if (pouring && !this.evening) sounds.setPourLevel(ride.level);
    this.hand.refresh(ride, time);
    this.moveQueue(delta);
    this.drawSteam();
    this.moveBlueGlass(delta);
    this.emitPuffs(delta);
  }

  // Input: one thumb, anywhere, or the space bar.

  private bindInput(): void {
    let source: string | null = null;
    const down = (from: string) => {
      sounds.unlock();
      if (source !== null) return;
      source = from;
      if (this.ride.phase === 'rolling' && !this.leaving) sounds.brake(this.ride.speed);
      this.ride.press();
      this.raiseGlass();
    };
    const up = (from: string) => {
      sounds.unlock();
      if (source !== from) return;
      source = null;
      const waited = this.ride.phase;
      this.ride.release();
      if (waited !== 'rolling' && this.ride.phase === 'rolling') sounds.puffOne();
    };
    const lift = (pointer: Phaser.Input.Pointer) => up(`pointer${pointer.id}`);
    this.input.on(Phaser.Input.Events.POINTER_DOWN, (pointer: Phaser.Input.Pointer, over: unknown[]) => {
      if (over.length === 0) down(`pointer${pointer.id}`);
    });
    this.input.on(Phaser.Input.Events.POINTER_UP, lift);
    this.input.on(Phaser.Input.Events.POINTER_UP_OUTSIDE, lift);
    const space = this.input.keyboard?.addKey('SPACE');
    space?.on(Phaser.Input.Keyboard.Events.DOWN, () => down('space'));
    space?.on(Phaser.Input.Keyboard.Events.UP, () => up('space'));

    const interrupt = () => {
      source = null;
      this.ride.cancel();
      sounds.stopPour();
    };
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

  /** The next glass flies up into the hands it is for, while the train brakes. */
  private raiseGlass(): void {
    const { ride } = this;
    if (this.evening || ride.phase !== 'braking' || ride.aim === null || !ride.nextGlass) return;
    const rider = this.train.riders[ride.aim];
    if (!rider || rider.rider.role === 'sleeper' || rider.rider.role === 'monkey') return;
    this.queue[ride.sent]?.setVisible(false);
    rider.arrival = 0;
    this.tweens.add({ targets: rider, arrival: 1, duration: numbers.brakeTime * 1000, ease: 'Cubic.easeOut' });
    rider.hold(ride.nextGlass);
  }

  // What the rules report

  private react(event: RideEvent): void {
    const { ride } = this;
    switch (event.type) {
      case 'caught':
        if (event.clean && !this.calm) this.cameras.main.shake(70, 0.0025);
        tick(event.clean ? 14 : 7);
        break;
      case 'pouring':
        if (!this.evening) sounds.startPour(ride.level);
        break;
      case 'paused':
        sounds.stopPour();
        if (event.short) this.popText('more', colours.light, 44);
        else sounds.served(ride.level, 'good');
        break;
      case 'served':
        this.showServed(event.rider, event.kind, event.quality, event.level, event.glass);
        break;
      case 'gathered':
        this.showGathered(event.rider, event.quality);
        break;
      case 'hushed':
        sounds.hush();
        this.train.riders[event.rider]?.person.setMood('meh');
        this.popText('shh', colours.light, 50);
        break;
      case 'stolen': {
        const kind = ride.queue[event.glass] ?? 'plain';
        const rider = ride.riders[event.rider];
        if (rider) this.served.push({ rider, glass: event.glass, quality: 'stolen' });
        tuneToday.push(null);
        this.queue[event.glass]?.setVisible(false);
        this.train.riders[event.rider]?.hold(kind);
        sounds.monkey(false);
        this.popText('monkey', colours.gold, 50);
        break;
      }
      case 'golden':
        sounds.whistle(false);
        this.popText('golden', colours.gold, 76, this.view.width / 2, 1000);
        this.tweens.add({ targets: this.glow, alpha: 1, duration: 200 });
        this.kettle.setGolden(true);
        break;
      case 'goldenOver':
        this.tweens.add({ targets: this.glow, alpha: 0, duration: 300 });
        this.kettle.setGolden(false);
        break;
      case 'joint':
        sounds.joint(Math.min(1, ride.speed / 420));
        break;
      case 'empty':
      case 'passed':
        break;
      case 'ended':
        this.endRide();
        break;
    }
  }

  private showServed(index: number, kind: GlassKind, quality: Quality, level: number, glass: number): void {
    const rider = this.ride.riders[index];
    const seen = this.train.riders[index];
    if (!rider || !seen) return;
    this.served.push({ rider, glass, quality });
    const note = noteHeights.reduce((best, height, i) => (Math.abs(height - level) < Math.abs((noteHeights[best] ?? 0) - level) ? i : best), 0);
    tuneToday.push(quality === 'untidy' ? null : note);
    sounds.stopPour();
    sounds.served(glassStyles[kind].line ? (noteHeights[3] ?? 0.7) : level, quality);
    seen.hold(kind, { level, golden: this.ride.golden > 0 });
    const { key, colour, size, mood } = TEXTS[quality];
    seen.person.setMood(mood);
    const blessed = rider.role === 'grandmother' && quality !== 'untidy';
    this.popText(blessed ? 'blessing' : key, colour, size);
    const { spoutX, glassBase } = this.view;
    const surface = glassBase - glassHeight(kind) * Math.min(1, level);
    if (quality === 'untidy') {
      this.drops.explode(24, spoutX, surface);
      this.shake(130, 0.005);
    } else if (quality !== 'good') {
      tick(22);
      this.sparks.explode(quality === 'just' ? 30 : 16, spoutX, surface);
    }
    if (!this.calm) this.tweens.add({ targets: seen.person, y: seen.person.y - 14, duration: 120, yoyo: true, ease: 'Quad.easeOut' });
  }

  private showGathered(index: number, quality: Quality): void {
    const rider = this.ride.riders[index];
    const seen = this.train.riders[index];
    if (!rider?.returning || !seen) return;
    this.gathered.push({ rider, quality });
    const { kind, full, blue = false } = rider.returning;
    seen.finish();
    seen.person.setMood(quality === 'untidy' ? 'shocked' : 'happy');
    sounds.clink(quality !== 'untidy');
    if (full && !blue) sounds.found();
    if (!blue) this.popText(quality === 'untidy' ? 'untidy' : full ? 'inside' : 'thanks', full ? colours.gold : colours.light, 46);
    const { spoutX, glassBase } = this.view;
    const glass = this.add.graphics().setPosition(spoutX, glassBase - 16).setDepth(DEPTH.tray);
    drawSmallGlass(glass, kind, { blue });
    if (full) this.sparks.explode(22, spoutX, glassBase - 120);
    if (blue) {
      this.blue?.destroy();
      this.blue = glass;
      return;
    }
    const slot = this.queue.length;
    this.queue.push(glass);
    this.tweens.add({ targets: glass, ...this.homeSlot(slot), scale: 0.5, delay: 130, duration: 330, ease: 'Cubic.easeInOut' });
  }

  /** Where a gathered glass stands on the counter. */
  private homeSlot(slot: number): { x: number; y: number } {
    const { width, counterTop } = this.view;
    const middle = width / 2;
    return { x: middle + (((slot + 1) >> 1) * (slot % 2 === 0 ? 1 : -1)) * 62, y: counterTop + 112 };
  }

  // Endings

  private endRide(): void {
    if (this.lastEvening && this.gathered.some(({ rider }) => rider.returning?.blue)) {
      this.finishStory();
      return;
    }
    sounds.whistle(true);
    this.leaving = { position: this.ride.position, speed: this.ride.speed, time: 0 };
    this.time.delayedCall(1700, () => this.leave());
  }

  private rollAway(delta: number): void {
    if (!this.leaving) return;
    const seconds = Math.min(0.05, delta / 1000);
    this.leaving.speed = Math.min(1500, this.leaving.speed + 900 * seconds);
    this.leaving.position += this.leaving.speed * seconds;
  }

  private leave(): void {
    if (this.daily) {
      this.scene.start('Daily', { served: this.served.map(({ quality }) => quality), total: this.ride.queue.length });
      return;
    }
    if (!this.evening) {
      if (!progress.taught) track('tutorial_done', { seconds: Math.round((this.time.now - this.startedAt) / 1000) });
      momentsToday = finishMorning(progress, this.served);
      save();
      this.cameras.main.fadeOut(350, 59, 36, 48);
      this.time.delayedCall(380, () => this.scene.start('Ride', {}));
      return;
    }
    const day = progress.day;
    const home = finishEvening(progress, this.gathered);
    save();
    track('day_complete', { day, home: home.length });
    for (const { note } of home) if (note !== null) track('note_found', { note });
    const gaps = tuneToday.length > 0 ? tuneToday : notesOf(day).slice(0, home.length);
    const data: HomeData = { day, home, moments: momentsToday, tune: gaps };
    this.scene.start('Home', data);
  }

  /** The train has stopped. It does not move again. */
  private finishStory(): void {
    finishEvening(progress, this.gathered);
    progress.ended = true;
    save();
    track('ending_seen', {});
    const { width, counterTop, spoutX } = this.view;
    for (const { person } of this.train.riders) person.setMood('happy');
    for (const friend of this.friends) friend.setMood('shocked');
    // A long quiet. The player's thumb expects the train to go, and it stays.
    this.time.delayedCall(2300, () => {
      const side = spoutX < width / 2 ? 1 : -1;
      const mother = new PassengerView(this).become('mother', 'calm').setPosition(width / 2 + side * (width / 2 + 120), counterTop + 10);
      mother.setDepth(DEPTH.friends + 2).setScale(0.92);
      this.tweens.add({ targets: mother, x: width / 2, duration: this.calm ? 1 : 3000, ease: 'Sine.easeInOut' });
      if (this.blue) this.tweens.add({ targets: this.blue, x: width / 2 + 128, y: counterTop + 96, scale: 0.62, delay: 2600, duration: 700, ease: 'Sine.easeInOut' });
      this.time.delayedCall(3300, () => {
        mother.setMood('happy');
        for (const friend of this.friends) friend.setMood('happy');
        this.sparks.explode(40, width / 2, counterTop - 120);
        sounds.playTune([...notesOf(progress.day)], 0.3);
      });
      this.time.delayedCall(7600, () => this.scene.start('Card', { cards: [{ type: 'ending' }], next: 'Title' }));
    });
  }

  // The blue glass, passed from window to window

  private startBlueGlass(): void {
    this.blueAt = this.ride.riders.length - 1;
    this.blueWait = 900;
    const final = this.train.riders[this.blueAt];
    final?.hold(null);
    // It begins far down the train and comes towards the stall, then back to whoever will hand it over.
    this.blueAt = Math.max(0, this.ride.riders.length - 9);
    this.blue = this.add.graphics().setDepth(DEPTH.tray);
    drawGlass(this.blue, 'plain', { blue: true });
    this.blue.setScale(0.62);
  }

  private moveBlueGlass(delta: number): void {
    if (!this.blue || !this.lastEvening || this.ride.phase === 'ended') return;
    const { riders } = this.ride;
    const final = riders.length - 1;
    const next = riders.findIndex((_, i) => !this.ride.done.has(i));
    this.blueWait -= delta;
    if (this.blueAt < final && (this.blueWait <= 0 || this.blueAt <= next)) {
      this.blueAt += 1;
      this.blueWait = 650;
    }
    const seen = this.train.riders[this.blueAt];
    if (!seen) return;
    const isHandedOver = this.blueAt === final;
    const x = this.train.x + seen.x + (isHandedOver ? 0 : 60);
    const y = isHandedOver ? this.view.glassBase : this.view.sill - 10;
    const ease = Math.min(1, delta / 130);
    this.blue.x += (x - this.blue.x) * (Math.abs(x - this.blue.x) > 900 ? 1 : ease);
    this.blue.y += (y - this.blue.y) * ease;
    this.blue.setScale(this.blue.scale + ((isHandedOver ? 1 : 0.62) - this.blue.scale) * ease);
  }

  // Drawing each frame

  private drawHeld(time: number): void {
    const { ride } = this;
    const index = ride.caught ?? (ride.phase === 'braking' ? ride.aim : null);
    const seen = index === null ? undefined : this.train.riders[index];
    if (!seen || this.evening) return;
    const kind = ride.nextGlass;
    if (!kind || ride.caught === null) return;
    const style = glassStyles[kind];
    const near = Math.abs(ride.level - ride.line) <= ride.perfectZone;
    // Tea in the dark bowl is never seen. Its line shows for a moment only.
    const isLineSeen = !style.hidden || ride.level < 0.22;
    seen.hold(kind, {
      level: ride.level,
      line: isLineSeen ? ride.line : null,
      later: ride.lines[ride.lineIndex + 1] ?? null,
      zone: ride.perfectZone,
      near,
      golden: ride.golden > 0,
      ripple: this.ripple,
      time,
    });
  }

  private drawPour(pouring: boolean, time: number, delta: number): void {
    const { ride, view } = this;
    const kind = ride.nextGlass;
    const inside = kind && ride.caught !== null ? Math.min(ride.level, 1) * glassHeight(kind) * (kind === 'cutting' ? 0.5 : 1) : 0;
    this.kettle.setPosition(view.spoutX, view.spoutY);
    const lean = this.calm ? 0 : Math.min(26, ride.speed / 16);
    this.kettle.pour(pouring, ride.phase === 'braking' && ride.aim !== null, view.glassBase - inside, -lean, time, delta);
  }

  /** The brass tray that rises to meet a glass. */
  private drawTray(raising: boolean): void {
    const { ride, view } = this;
    const g = this.tray.clear();
    const rest = view.counterTop + 6;
    const share = raising || ride.phase === 'lingering' ? ride.level / numbers.tray.line : 0;
    const y = rest + (view.glassBase + 8 - rest) * share;
    const near = raising && Math.abs(ride.level - ride.line) <= ride.perfectZone;
    if (ride.phase === 'ended' && !this.leaving && this.lastEvening) return;
    g.lineStyle(16, colours.ink).lineBetween(view.spoutX, y + 10, view.spoutX, rest + 40);
    g.lineStyle(8, 0xb97a50).lineBetween(view.spoutX, y + 10, view.spoutX, rest + 40);
    g.fillStyle(colours.ink).fillEllipse(view.spoutX, y + 6, 172, 40);
    g.fillStyle(near ? colours.gold : 0xd9a24a).fillEllipse(view.spoutX, y + 4, 160, 30);
    g.fillStyle(0xffffff, 0.3).fillEllipse(view.spoutX - 24, y, 70, 10);
    if (!raising) return;
    // Where the tray should meet the glass.
    const target = view.glassBase + 8;
    const colour = near ? colours.gold : colours.light;
    for (const side of [-1, 1]) {
      const x = view.spoutX + side * 92;
      g.fillStyle(colours.ink).fillTriangle(x - side * 6, target, x + side * 24, target - 20, x + side * 24, target + 20);
      g.fillStyle(colour).fillTriangle(x, target, x + side * 19, target - 13, x + side * 19, target + 13);
    }
  }

  /** Small clouds that fill as steam builds. */
  private drawSteam(): void {
    const g = this.steam.clear();
    if (this.evening) return;
    const { golden, steam } = this.ride;
    const count = golden > 0 ? numbers.steam.goldenRiders : numbers.steam.golden;
    const full = golden > 0 ? golden : steam;
    for (let i = 0; i < count; i++) {
      const x = (i - (count - 1) / 2) * 30;
      const lit = i < full;
      g.fillStyle(colours.ink).fillCircle(x, 0, 13);
      g.fillStyle(lit ? (golden > 0 ? colours.gold : colours.light) : 0x8a7484).fillCircle(x, 0, lit ? 9 : 5);
    }
  }

  private emitPuffs(delta: number): void {
    this.puffWait -= delta;
    const { ride, view } = this;
    if (this.puffWait > 0) return;
    this.puffWait = 130;
    if (ride.phase === 'rolling' && ride.speed < ride.topSpeed * 0.8) {
      this.puffs.emitParticleAt(Phaser.Math.Between(0, view.width), view.rail - 6, 2);
    }
    const kind = ride.nextGlass;
    if (!this.evening && ride.caught !== null && kind && ride.level > 0.12) {
      // The fuller the glass, the more steam. For the dark bowl this is all there is to see.
      const count = glassStyles[kind].hidden ? 1 + Math.floor(ride.level * 4) : 1;
      const x = view.spoutX + Phaser.Math.Between(-30, 30) + (kind === 'cutting' ? cupsStart : 0);
      this.puffs.emitParticleAt(x, view.glassBase - glassHeight(kind) * Math.max(0.6, ride.level), count);
    }
  }

  // The counter, and what stands on it

  private createQueue(): void {
    this.queue = this.ride.queue.map((kind) => {
      const g = this.add.graphics().setDepth(DEPTH.queue);
      drawSmallGlass(g, kind);
      return g;
    });
    this.queueCount = label(this, 0, 0, '', 40).setDepth(DEPTH.queue);
  }

  /** The next glass stands under the kettle, the ones after it beside, smaller. */
  private moveQueue(delta: number): void {
    if (this.evening) return;
    const { spoutX, counterTop, width } = this.view;
    const ease = Math.min(1, delta / 90);
    const seen = width > 900 ? 5 : 3;
    this.queue.forEach((glass, i) => {
      const place = i - this.ride.sent;
      if (place < 0) {
        glass.setVisible(false);
        return;
      }
      const slot = Math.min(place, seen);
      const x = spoutX + (slot === 0 ? 0 : 60 + slot * 104);
      const scale = slot === 0 ? 0.62 : 0.5 - slot * 0.03;
      glass.x += (x - glass.x) * ease;
      glass.y = counterTop + 114;
      glass.setScale(glass.scale + (scale - glass.scale) * ease);
      const inHand = place === 0 && (this.ride.caught !== null || (this.ride.phase === 'braking' && this.ride.aim !== null));
      glass.setVisible(place < seen && !inHand);
    });
    const more = this.queue.length - this.ride.sent - seen;
    this.queueCount.setText(more > 0 ? `+${more}` : '').setPosition(spoutX + 84 + seen * 104, counterTop + 82);
  }

  private createHud(day: number): void {
    const name = this.daily ? t('daily') : t('day', { n: day });
    this.hud = {
      mute: new MuteButton(this, 0, 54),
      title: label(this, 0, 54, name, 40).setOrigin(0, 0.5),
      home: new Button(this, 60, 54, { width: 84, height: 76, icon: 'icon-stall', colour: 'plain', onPress: () => this.scene.start('Title') }),
    };
    this.steam = this.add.graphics().setDepth(DEPTH.hud);
    fit(this.hud.title, 210).setDepth(DEPTH.hud);
    this.hud.mute.setDepth(DEPTH.hud);
    this.hud.home.setDepth(DEPTH.hud);
  }

  /** Grandfather watches from the platform. Later he is not alone. */
  private addFriends(): void {
    const mood: Mood = progress.ended || progress.notes >= 6 ? 'happy' : progress.notes >= 2 ? 'calm' : this.evening ? 'sad' : 'waiting';
    this.friends = [new PassengerView(this).become('grandfather', mood)];
    if (progress.ended) this.friends.push(new PassengerView(this).become('mother', 'happy'));
    for (const friend of this.friends) friend.setDepth(DEPTH.friends + 2).setScale(0.62);
  }

  private addDecorations(stage: number): void {
    const wide = (key: string) => this.add.image(0, 0, key).setDepth(DEPTH.counter).setScale(1 / 1.5);
    this.decorations = [];
    if (stage >= 1) this.decorations.push(wide('counter-lights').setOrigin(0.5, 0));
    if (stage >= 2) this.decorations.push(wide('counter-flowers').setOrigin(0.5, 0));
    if (stage >= 3) this.decorations.push(this.add.image(0, 0, 'awning').setOrigin(0.5, 0).setDepth(DEPTH.hud - 1).setData('top', true));
  }

  private layOut(width: number, height: number): void {
    this.view = computeLayout(width, height, this.evening);
    const { rail, counterTop, spoutX, glassBase } = this.view;
    this.scenery.layOut(width, height, rail, (g) => {
      g.fillStyle(colours.light, 0.5).fillRect(0, rail + 22, width, 10);
      g.fillStyle(colours.ink, 0.1);
      for (let x = (width / 2) % 120; x < width; x += 120) g.fillRect(x, rail + 32, 4, height);
    });
    this.train.y = this.view.trainTop;
    bake(this.counter, `counter-${this.scene.key}`, width, height - counterTop + 5, (g) => drawCounter(g, width, height - counterTop + 5));
    this.counter.setPosition(0, counterTop - 5);
    this.decorations.forEach((thing) => {
      if (thing.getData('top')) thing.setPosition(width / 2, -4).setScale(Math.max(1, width / 960) / 1.5, 1 / 1.5);
      else thing.setPosition(width / 2, counterTop + 140);
    });
    const side = this.evening ? 1 : -1;
    this.friends.forEach((friend, i) => friend.setPosition(width / 2 - side * (width / 2 - 74 - i * 104), counterTop + 10));
    this.hand.setPosition(spoutX, glassBase + 40);
    this.steam.setPosition(width / 2 + 26, 54);
    this.hud.mute.setX(width - 56);
    this.hud.title.setPosition(116, 52);
    this.glow.clear();
    for (const [size, alpha] of [
      [70, 0.16],
      [44, 0.26],
      [20, 0.6],
    ] as const) {
      this.glow.lineStyle(size, colours.gold, alpha).strokeRect(0, 0, width, height);
    }
    this.drawMist();
  }

  /** In the misty season the far end of the train is hidden. */
  private drawMist(): void {
    const g = this.mist.clear();
    if (this.season !== 'mist' || this.evening) return;
    const { width, spoutX, counterTop } = this.view;
    for (let i = 0; i < 6; i++) {
      const x = spoutX + 330 + i * 36;
      g.fillStyle(0xf3f3f0, 0.24).fillRect(x, 0, width - x + 10, counterTop);
    }
  }

  // Words and effects

  private announce(day: number, wedding: boolean): void {
    const { width, sill } = this.view;
    const title = this.daily ? t('daily') : wedding ? t('wedding') : t(this.evening ? 'evening' : 'morning');
    const main = fit(label(this, width / 2, sill - 60, title, 84, colours.gold), 680).setDepth(DEPTH.effects);
    const under = fit(label(this, width / 2, sill + 26, this.daily ? '' : `${t('day', { n: day })} · ${t(this.season)}`, 48), 640).setDepth(DEPTH.effects);
    for (const text of [main, under]) {
      this.tweens.add({ targets: text, alpha: 0, delay: 1300, duration: 400, onComplete: () => text.destroy() });
    }
  }

  private popText(key: TextKey, colour: number, size: number, x = this.view.spoutX, hold = 420): void {
    // Above the roof where there is sky, otherwise over the window.
    const y = this.view.trainTop > 170 ? this.view.trainTop - 40 : this.view.sill - 236;
    const text = fit(label(this, Math.max(125, Math.min(this.view.width - 125, x)), y, t(key), size, colour), hold > 420 ? 680 : 240).setDepth(DEPTH.effects);
    const { scale } = text;
    if (!this.calm) this.tweens.add({ targets: text, scale: { from: scale / 2, to: scale }, duration: 160, ease: 'Back.easeOut' });
    this.tweens.add({ targets: text, y: y - (this.calm ? 0 : 26), alpha: 0, delay: hold, duration: 300, onComplete: () => text.destroy() });
  }

  private shake(duration: number, strength: number): void {
    if (!this.calm) this.cameras.main.shake(duration, strength);
  }

  private createParticles(): void {
    // Textures outlive the scene, so these are only made once.
    if (!this.textures.exists(DOT)) {
      const g = this.make.graphics({}, false);
      g.fillStyle(0xffffff).fillCircle(16, 16, 16).generateTexture(DOT, 32, 32);
      g.clear().fillStyle(colours.rain).fillRoundedRect(0, 0, 4, 34, 2).generateTexture(DROP, 4, 34);
      g.destroy();
    }
    const burst = (config: Phaser.Types.GameObjects.Particles.ParticleEmitterConfig) =>
      this.add.particles(0, 0, DOT, { emitting: false, ...config }).setDepth(DEPTH.effects);
    this.puffs = burst({
      speedX: { min: -30, max: 30 },
      speedY: { min: -70, max: -35 },
      lifespan: { min: 700, max: 1200 },
      scale: { start: 0.35, end: 1.4 },
      alpha: { start: 0.3, end: 0 },
    });
    this.drops = burst({
      speed: { min: 90, max: 260 },
      angle: { min: 215, max: 325 },
      gravityY: 900,
      lifespan: { min: 250, max: 520 },
      scale: { start: 0.24, end: 0.08 },
      tint: [0xb8692e, 0xd99a5a, 0xf3d9ae],
    });
    this.sparks = burst({
      speed: { min: 140, max: 340 },
      lifespan: { min: 300, max: 600 },
      scale: { start: 0.35, end: 0 },
      tint: [colours.gold, colours.light],
    });
    if (this.calm) return;
    const across = { min: 0, max: 2600 };
    if (this.season === 'rain') {
      this.add.particles(0, 0, DROP, { x: across, y: -40, speedY: { min: 900, max: 1200 }, speedX: -120, rotate: 6, lifespan: 1700, quantity: 2, frequency: 34, alpha: 0.5 }).setDepth(DEPTH.weather);
    } else if (this.season === 'festival' || this.season === 'harvest' || this.lastEvening) {
      const tint = this.season === 'festival' || this.lastEvening ? [0xff9d2e, 0xff6f91, 0xffc23a] : [0xe0a040, 0xd98a3a];
      this.add.particles(0, 0, DOT, { x: across, y: -20, speedY: { min: 70, max: 130 }, speedX: this.season === 'harvest' ? -160 : { min: -30, max: 30 }, lifespan: 14000, frequency: 190, scaleX: 0.42, scaleY: 0.26, rotate: { start: 0, end: 360 }, tint }).setDepth(DEPTH.weather);
    }
  }
}

/** A small buzz in the hand, on phones that can. Browsers allow it only after a first touch. */
function tick(milliseconds: number): void {
  if (navigator.userActivation?.hasBeenActive && !reducedMotion()) navigator.vibrate?.(milliseconds);
}

/** A wide wooden counter with a cloth hanging from its edge. */
function drawCounter(g: Phaser.GameObjects.Graphics, width: number, height: number): void {
  g.fillStyle(colours.ink).fillRect(0, 0, width, height);
  g.fillStyle(colours.woodLight).fillRect(0, 5, width, 136);
  g.fillStyle(colours.light, 0.3).fillRect(0, 5, width, 8);
  g.fillStyle(colours.ink, 0.08);
  for (const y of [44, 84]) g.fillRect(0, y, width, 4);
  g.fillStyle(colours.wood).fillRect(0, 146, width, height);
  g.fillStyle(0xd6503f).fillRect(0, 146, width, 46);
  g.fillStyle(colours.panel).fillRect(0, 163, width, 9);
  for (let x = ((width / 2) % 60) - 60; x < width; x += 60) {
    g.fillStyle(0xd6503f).fillTriangle(x, 191, x + 60, 191, x + 30, 222);
    g.fillStyle(colours.panel).fillCircle(x + 30, 198, 6);
  }
  g.fillStyle(colours.ink, 0.14);
  for (let x = (width / 2) % 150; x < width; x += 150) g.fillRect(x, 226, 5, height);
}
