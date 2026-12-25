import { glassStyles, noteHeights, type GlassKind } from '../config/glasses';
import type { LifeId, Look, Role } from '../config/people';
import { ride as numbers } from '../config/ride';

export type Quality = 'just' | 'perfect' | 'good' | 'untidy';
export type Mode = 'morning' | 'evening';

export interface Rider {
  look: Look;
  role: Role;
  /** Distance along the train. */
  x: number;
  /** The glass they would love, or null when anything will do. */
  wants: GlassKind | null;
  life?: LifeId;
  /** Evening only: which away glass they hold, by position in the list, and whether something is inside. */
  returning?: { index: number; kind: GlassKind; full: boolean; blue?: boolean };
}

export interface RideOptions {
  mode: Mode;
  riders: readonly Rider[];
  /** Morning only: glasses in the order they go out. */
  queue?: readonly GlassKind[];
  /** Morning only: steps of the tune, one per glass. */
  notes?: readonly number[];
  day?: number;
  windy?: boolean;
  /** Level already in each glass. */
  rain?: number;
  /** The last evening: the train waits at the final window by itself. */
  last?: boolean;
  /** While learning, the train waits at this many people. */
  patient?: number;
}

export type RideEvent =
  | { type: 'caught'; rider: number; clean: boolean }
  | { type: 'empty' }
  | { type: 'pouring'; rider: number }
  | { type: 'paused'; rider: number; short: boolean }
  | { type: 'served'; rider: number; kind: GlassKind; quality: Quality; level: number; glass: number }
  | { type: 'gathered'; rider: number; quality: Quality }
  | { type: 'hushed'; rider: number }
  | { type: 'stolen'; rider: number; glass: number }
  | { type: 'passed'; rider: number }
  | { type: 'golden' }
  | { type: 'goldenOver' }
  | { type: 'joint' }
  | { type: 'ended' };

type Phase = 'rolling' | 'braking' | 'still' | 'pouring' | 'lingering' | 'ended';

const EPSILON = 1e-9;
const JOINT = 136;

/** Fades from `first` on day 1 to `last` on day `until`. */
const fade = (first: number, last: number, day: number, until: number): number =>
  first + (last - first) * Math.min(1, Math.max(0, (day - 1) / (until - 1)));

/**
 * One train going past the stall. Holding brakes it and pours, letting go lets it roll.
 * In the evening the same thumb raises the tray instead. Knows nothing about drawing.
 */
export class Ride {
  readonly mode: Mode;
  readonly riders: readonly Rider[];
  readonly queue: readonly GlassKind[];
  /** How far the train has rolled. Rider `x` is under the spout when this equals it. */
  position = -numbers.runUp;
  speed: number;
  phase: Phase = 'rolling';
  /** Rider under the spout, or null. */
  caught: number | null = null;
  /** Spout to glass, once stopped. */
  offset = 0;
  level = 0;
  /** Lines of the glass being filled, and which one is next. */
  lines: readonly number[] = [];
  lineIndex = 0;
  /** Glasses gone out so far. */
  sent = 0;
  steam = 0;
  /** Riders left in golden steam. */
  golden = 0;
  /** Riders already served, or passed. */
  readonly done = new Set<number>();
  /** Who the train is stopping for, while it brakes. */
  aim: number | null = null;

  private readonly day: number;
  private readonly windy: boolean;
  private readonly rain: number;
  private readonly notes: readonly number[];
  private readonly last: boolean;
  private readonly patient: number;
  private readonly end: number;
  private holding = false;
  private brake = { from: 0, to: 0, speed: 0, time: 0, length: 1 };
  private restLeft = 0;
  private lingerLeft = 0;
  private flawed = false;
  private topped = false;
  private guardLeft = 0;
  private travelled = 0;
  private events: RideEvent[] = [];

  constructor({ mode, riders, queue = [], notes = [0], day = 1, windy = false, rain = 0, last = false, patient = 0 }: RideOptions) {
    this.mode = mode;
    this.riders = riders;
    this.queue = queue;
    this.notes = notes;
    this.day = day;
    this.windy = windy;
    this.rain = rain;
    this.last = last;
    this.patient = patient;
    this.end = (riders.at(-1)?.x ?? 0) + 700;
    this.speed = this.topSpeed;
  }

  get topSpeed(): number {
    const { first, full, fullDay, perSteam, wind } = numbers.speed;
    const calm = this.mode === 'evening' ? 0.95 : 1;
    const guard = this.guardLeft > 0 ? numbers.guard.slower : 1;
    return (fade(first, full, this.day, fullDay) + this.steam * perSteam + (this.windy ? wind : 0)) * calm * guard;
  }

  /** The glass that goes out next, or null in the evening and when the shelf is empty. */
  get nextGlass(): GlassKind | null {
    return this.queue[this.sent] ?? null;
  }

  get perfectZone(): number {
    if (this.mode === 'evening') return numbers.tray.perfect;
    const { perfectFirst, perfect } = numbers.pour;
    const extra = this.nextGlass ? (glassStyles[this.nextGlass].zone ?? 0) : 0;
    return fade(perfectFirst, perfect, this.day, numbers.speed.fullDay) + extra;
  }

  /** The first people of all: nothing hurries. */
  get learning(): boolean {
    return this.done.size < this.patient;
  }

  /** The line being poured to. */
  get line(): number {
    return this.lines[this.lineIndex] ?? 1;
  }

  press(): void {
    if (this.holding || this.phase === 'ended') return;
    this.holding = true;
    if (this.phase === 'lingering') {
      this.startPour();
      return;
    }
    if (this.phase === 'still') {
      this.catchHere();
      return;
    }
    if (this.phase !== 'rolling') return;
    this.restLeft = 0;
    const stop = this.position + (this.speed * numbers.brakeTime) / 2;
    const near = this.nearest(stop);
    let to = near ? this.helped(stop, near.x) : stop;
    let length = numbers.brakeTime;
    const short = near ? near.x - to : 0;
    if (near && short > numbers.catch.reach && short <= numbers.catch.early) {
      // Too soon. Roll on to the edge of reach instead of stopping dead before them.
      to = near.x - numbers.catch.reach * 0.8;
      length += (to - stop) / Math.max(120, this.speed);
    } else if (near && short < -numbers.catch.reach && short >= -numbers.catch.late) {
      to = near.x + numbers.catch.reach * 0.8;
    }
    this.aim = near && Math.abs(to - near.x) <= numbers.catch.reach + EPSILON ? near.index : null;
    this.brake = { from: this.position, to, speed: this.speed, time: 0, length };
    this.phase = 'braking';
  }

  release(): void {
    if (!this.holding) return;
    this.holding = false;
    if (this.phase === 'pouring') this.stopPour();
    else if (this.phase === 'still' || this.phase === 'braking') this.roll();
  }

  /** The system took the touch away. Stop pouring, but do not judge it. */
  cancel(): void {
    if (this.phase === 'pouring') {
      this.phase = 'lingering';
      this.lingerLeft = Infinity;
    }
    this.holding = false;
    if (this.phase === 'braking' || this.phase === 'still') this.roll();
  }

  update(seconds: number): RideEvent[] {
    const step = Math.min(seconds, numbers.maxStep);
    if (this.phase === 'rolling') this.rollOn(step);
    else if (this.phase === 'braking') this.brakeOn(step);
    else if (this.phase === 'pouring') this.pourOn(step);
    else if (this.phase === 'lingering') this.lingerOn(step);
    const events = this.events;
    this.events = [];
    return events;
  }

  private rollOn(step: number): void {
    if (this.restLeft > 0) {
      this.restLeft -= step;
      return;
    }
    this.speed = Math.min(this.topSpeed, this.speed + numbers.speed.acceleration * step);
    const waitFor = this.learning ? this.nearest(this.position) : null;
    // It glides to a stop by itself, and stays until the thumb comes down.
    if (waitFor) this.speed = Math.min(this.speed, Math.max(0, (waitFor.x - this.position) * 4));
    const before = this.position;
    this.position += this.speed * step;
    this.travelled += this.position - before;
    while (this.travelled >= JOINT) {
      this.travelled -= JOINT;
      this.events.push({ type: 'joint' });
    }
    const final = this.riders.length - 1;
    if (this.last && !this.done.has(final) && this.position >= (this.riders[final]?.x ?? 0)) {
      // The chain has been pulled. The train waits as long as it takes.
      this.position = this.riders[final]?.x ?? 0;
      this.speed = 0;
      this.phase = 'still';
      return;
    }
    this.riders.forEach((rider, index) => {
      if (this.done.has(index) || this.position <= rider.x + numbers.catch.reach) return;
      this.done.add(index);
      this.events.push({ type: 'passed', rider: index });
    });
    const outOfGlasses = this.mode === 'morning' && this.nextGlass === null;
    if (this.position >= this.end || (outOfGlasses && this.phase === 'rolling')) this.finish();
  }

  private finish(): void {
    if (this.phase === 'ended') return;
    this.phase = 'ended';
    this.events.push({ type: 'ended' });
  }

  private brakeOn(step: number): void {
    const { brake } = this;
    brake.time = Math.min(brake.length, brake.time + step);
    const s = brake.time / brake.length;
    // A smooth curve that leaves at the speed the train had and arrives at rest, so it never jerks.
    const before = this.position;
    this.position =
      brake.from * (2 * s ** 3 - 3 * s ** 2 + 1) +
      brake.speed * brake.length * (s ** 3 - 2 * s ** 2 + s) +
      brake.to * (3 * s ** 2 - 2 * s ** 3);
    if (step > 0) this.speed = Math.max(0, (this.position - before) / step);
    if (s < 1) return;
    this.speed = 0;
    this.phase = 'still';
    this.catchHere();
    this.aim = null;
  }

  private nearest(at: number): { index: number; x: number } | null {
    let best: { index: number; x: number } | null = null;
    this.riders.forEach(({ x, returning }, index) => {
      // In the evening some people only wave.
      if (this.done.has(index) || (this.mode === 'evening' && !returning)) return;
      if (!best || Math.abs(x - at) < Math.abs(best.x - at)) best = { index, x };
    });
    return best;
  }

  /** Pulls a stop towards the glass, so near enough is good enough. */
  private helped(stop: number, x: number): number {
    const { helpFirst, help, helpUntil, reach } = numbers.catch;
    const snap = this.golden > 0 ? reach : fade(helpFirst, help, this.day, helpUntil);
    const gap = stop - x;
    if (Math.abs(gap) > reach + snap) return stop;
    return x + Math.sign(gap) * Math.max(0, Math.abs(gap) - snap);
  }

  private catchHere(): void {
    const near = this.nearest(this.position);
    const rider = near && this.riders[near.index];
    if (!near || !rider || Math.abs(this.position - near.x) > numbers.catch.reach + EPSILON) {
      this.events.push({ type: 'empty' });
      return;
    }
    const { index } = near;
    if (rider.role === 'sleeper') {
      this.loseSteam();
      this.done.add(index);
      this.events.push({ type: 'hushed', rider: index });
      return;
    }
    if (rider.role === 'monkey' && this.mode === 'morning') {
      this.done.add(index);
      this.events.push({ type: 'stolen', rider: index, glass: this.sent });
      this.sent += 1;
      return;
    }
    this.caught = index;
    this.offset = this.position - near.x;
    this.flawed = Math.abs(this.offset) > numbers.catch.clean;
    this.topped = false;
    this.lineIndex = 0;
    this.level = this.mode === 'morning' ? this.rain : 0;
    this.lines = this.linesFor();
    this.events.push({ type: 'caught', rider: index, clean: !this.flawed });
    if (this.holding) this.startPour();
  }

  private linesFor(): number[] {
    const kind = this.nextGlass;
    if (this.mode === 'evening' || !kind) return [numbers.tray.line];
    const { line, firstLine } = glassStyles[kind];
    const note = noteHeights[this.notes[this.sent % this.notes.length] ?? 0] ?? 0.667;
    // A second line needs room above the first.
    const main = line ?? (firstLine === undefined ? note : Math.max(note, 0.667));
    return firstLine === undefined ? [main] : [firstLine, main];
  }

  private startPour(): void {
    if (this.caught === null) return;
    this.phase = 'pouring';
    this.events.push({ type: 'pouring', rider: this.caught });
  }

  private pourOn(step: number): void {
    const kind = this.nextGlass;
    const style = this.mode === 'morning' && kind ? glassStyles[kind] : null;
    const rate = style ? style.rate * numbers.pour.speed * (style.shape?.(this.level) ?? 1) : numbers.tray.rate;
    const before = this.level;
    this.level = Math.min(1, this.level + rate * step);
    if (style?.creep) this.position += (this.level - before) * style.creep;
    // Golden steam lets go for you, exactly at the line.
    if (this.golden > 0 && this.level >= this.line) {
      this.level = this.line;
      this.stopPour();
    } else if (this.level >= 1) {
      this.stopPour();
    }
  }

  private stopPour(): void {
    if (this.caught === null) return;
    const good = this.mode === 'evening' ? numbers.tray.good : numbers.pour.good;
    const miss = this.level - this.line;
    if (miss < -good - EPSILON) {
      this.topped = true;
      this.linger(true);
      return;
    }
    const spilled = this.level >= 1 - EPSILON;
    if (spilled || miss > good + EPSILON) {
      this.serve('untidy');
      return;
    }
    const zone = this.perfectZone + (miss > 0 ? numbers.pour.late : 0);
    if (Math.abs(miss) > zone + EPSILON || this.topped) this.flawed = true;
    if (this.lineIndex < this.lines.length - 1) {
      this.lineIndex += 1;
      this.topped = false;
      this.linger(false);
      return;
    }
    this.serve(this.flawed ? 'good' : 'perfect');
  }

  private linger(short: boolean): void {
    this.phase = 'lingering';
    const hurried = this.riders[this.caught ?? -1]?.role === 'hurried';
    this.lingerLeft = hurried ? numbers.pour.lingerHurried : numbers.pour.linger;
    this.events.push({ type: 'paused', rider: this.caught ?? 0, short });
  }

  private lingerOn(step: number): void {
    const kind = this.nextGlass;
    const leak = this.mode === 'morning' && kind ? (glassStyles[kind].leak ?? 0) : 0;
    this.level = Math.max(0, this.level - leak * step);
    if (!this.learning) this.lingerLeft -= step;
    if (this.lingerLeft <= 0) this.serve('untidy');
  }

  private serve(quality: 'perfect' | 'good' | 'untidy'): void {
    const index = this.caught;
    const rider = index === null ? undefined : this.riders[index];
    if (index === null || !rider) return;
    this.done.add(index);
    this.countSteam(quality);
    if (this.mode === 'evening') {
      this.events.push({ type: 'gathered', rider: index, quality });
    } else {
      const kind = this.nextGlass ?? 'plain';
      const just = quality !== 'untidy' && rider.wants === kind;
      this.events.push({
        type: 'served',
        rider: index,
        kind,
        quality: just ? 'just' : quality,
        level: this.level,
        glass: this.sent,
      });
      this.sent += 1;
      if (rider.role === 'guard' && quality !== 'untidy') this.guardLeft = numbers.guard.riders + 1;
      if (rider.role === 'grandmother' && quality !== 'untidy') this.addSteam();
    }
    if (this.guardLeft > 0) this.guardLeft -= 1;
    this.caught = null;
    if (this.last && index === this.riders.length - 1) {
      this.finish();
      return;
    }
    this.restLeft = numbers.rest;
    this.roll();
  }

  private countSteam(quality: 'perfect' | 'good' | 'untidy'): void {
    if (this.golden > 0) {
      this.golden -= 1;
      if (this.golden === 0) this.events.push({ type: 'goldenOver' });
      return;
    }
    if (quality === 'untidy') this.loseSteam();
    else if (quality === 'perfect') this.addSteam();
  }

  private addSteam(): void {
    if (this.golden > 0 || this.mode === 'evening') return;
    this.steam += 1;
    if (this.steam < numbers.steam.golden) return;
    this.steam = 0;
    this.golden = numbers.steam.goldenRiders;
    this.events.push({ type: 'golden' });
  }

  private loseSteam(): void {
    this.steam = 0;
  }

  /** Sets the train moving again. */
  private roll(): void {
    this.phase = 'rolling';
    this.speed = Math.max(this.speed, this.topSpeed * numbers.speed.start);
  }
}
