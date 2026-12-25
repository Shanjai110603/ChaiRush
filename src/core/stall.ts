import { balance } from '../config/balance';
import { passengerKinds } from '../config/passengers';
import { travellerArrival } from '../config/story';
import { rulesFor, type TrainRules } from './rules';
import { newPassenger, pickType, type Passenger } from './passengers';
import { glassWithTarget, newGlass, pourInto, type Glass } from './pour';
import { judgePour, nextStreak, payFor, type PourResult } from './scoring';

export type WindowPhase = 'arriving' | 'waiting' | 'empty' | 'monkey';

export interface StallWindow {
  phase: WindowPhase;
  /** Seconds left in this phase. Unused while waiting. */
  phaseLeft: number;
  passenger: Passenger;
  glass: Glass;
}

export type StallEvent =
  | { type: 'arrived'; column: number }
  | { type: 'pourStarted'; column: number }
  | { type: 'pourStopped'; column: number }
  | { type: 'judged'; column: number; result: PourResult; pay: number; streak: number }
  /** Patience ran out. No coins, but the streak is kept. */
  | { type: 'gaveUp'; column: number }
  /** A tutorial glass was overfilled and emptied again. */
  | { type: 'retried'; column: number }
  | { type: 'tutorialDone' }
  /** Ravi served a glass. It counts as Good and leaves the streak alone. */
  | { type: 'helped'; column: number; pay: number }
  | { type: 'monkeyCame'; column: number }
  | { type: 'shooed'; column: number; reward: number }
  | { type: 'stole'; column: number; coins: number }
  | { type: 'rushStarted' }
  | { type: 'rushEnded' };

export interface StallOptions {
  /** What makes this train different. Defaults to train 1 without upgrades. */
  rules?: TrainRules;
  /** Start with one frozen practice glass. */
  tutorial?: boolean;
  random?: () => number;
}

const MIDDLE = Math.floor(balance.window.count / 2);

interface Hold {
  source: string;
  column: number;
}

/** The counter: three windows, one kettle, and whoever is holding. Knows nothing about drawing. */
export class Stall {
  readonly windows: StallWindow[];
  coins = 0;
  streak = 0;
  /** Perfects collected towards the next Rush. */
  rushCharge = 0;
  rushLeft = 0;
  /** True until the practice glass is served. Only the middle window is in use. */
  tutorial: boolean;
  /** Turned off shortly before the train leaves. */
  refilling = true;

  /** Kettle position in columns. Fractional while it moves. */
  kettle: number = MIDDLE;
  private kettleFrom = this.kettle;
  private kettleTo = this.kettle;
  private kettleTime: number = balance.kettle.travelTime;

  /** Fingers and keys that are down, oldest first. Only the first one pours. */
  private holds: Hold[] = [];
  private pouring = false;
  private events: StallEvent[] = [];
  readonly rules: TrainRules;
  /** Seconds until Ravi can serve again. */
  private helperLeft: number;
  private readonly random: () => number;
  private arrivals = 0;
  private monkeyCame = false;

  constructor({ rules = rulesFor(1), tutorial = false, random = Math.random }: StallOptions = {}) {
    this.rules = rules;
    this.helperLeft = rules.helperEvery ?? 0;
    this.tutorial = tutorial;
    this.random = random;
    this.windows = Array.from({ length: balance.window.count }, () => this.arrival());
    if (tutorial) this.setUpTutorial();
  }

  get inRush(): boolean {
    return this.rushLeft > 0;
  }

  /** The column receiving tea right now, or null. */
  get pouringColumn(): number | null {
    return this.pouring ? (this.holds[0]?.column ?? null) : null;
  }

  press(source: string, pressed: number): void {
    const column = this.tutorial ? MIDDLE : pressed;
    if (this.shoo(column)) return;
    if (!this.windows[column] || this.holds.some((hold) => hold.source === source)) return;
    this.holds.push({ source, column });
    if (this.holds.length === 1) this.sendKettle(column);
  }

  /** A tap on the monkey sends it off, for a small reward. */
  private shoo(column: number): boolean {
    const window = this.windows[column];
    if (window?.phase !== 'monkey') return false;
    const { reward } = balance.monkey;
    this.coins += reward;
    this.empty(window);
    this.events.push({ type: 'shooed', column, reward });
    return true;
  }

  release(source: string): void {
    const index = this.holds.findIndex((hold) => hold.source === source);
    if (index < 0) return;
    if (index > 0) {
      this.holds.splice(index, 1);
      return;
    }
    const column = this.stopPouring();
    this.dropActiveHold();
    if (column !== null) this.judge(column);
  }

  /** The system took the touch away (a call, a tab switch). Stop, but do not judge the player for it. */
  cancel(): void {
    this.stopPouring();
    this.holds = [];
  }

  /** Moves time forward and returns everything that happened since the last call. */
  update(seconds: number): StallEvent[] {
    const step = Math.min(seconds, balance.pour.maxStep);
    this.updateWindows(step);
    this.updateKettle(step);
    this.updatePour(step);
    this.updateRush(step);
    this.updateHelper(step);
    const events = this.events;
    this.events = [];
    return events;
  }

  private arrival(): StallWindow {
    this.arrivals += 1;
    const isTraveller = this.rules.traveller && this.arrivals === travellerArrival;
    const type = isTraveller ? 'traveller' : pickType(this.rules.train, this.random);
    return {
      phase: 'arriving',
      phaseLeft: balance.window.arriveTime,
      passenger: newPassenger(type, this.random, this.rules.patience),
      glass: newGlass(passengerKinds[type].glass, this.random),
    };
  }

  private setUpTutorial(): void {
    this.windows.forEach((window, column) => {
      if (column !== MIDDLE) {
        this.empty(window);
        return;
      }
      window.passenger = newPassenger('regular', this.random);
      window.glass = glassWithTarget(passengerKinds.regular.glass, balance.tutorial.target);
    });
  }

  private empty(window: StallWindow): void {
    window.phase = 'empty';
    window.phaseLeft = balance.window.refillDelay;
  }

  private updateWindows(step: number): void {
    this.windows.forEach((window, column) => {
      if (window.phase === 'waiting') {
        this.wait(window, column, step);
        return;
      }
      if (window.phase === 'empty' && (this.tutorial || !this.refilling)) return;
      window.phaseLeft -= step;
      if (window.phaseLeft > 0) return;
      if (window.phase === 'arriving') {
        window.phase = 'waiting';
      } else if (window.phase === 'monkey') {
        const coins = Math.min(balance.monkey.steals, this.coins);
        this.coins -= coins;
        this.empty(window);
        this.events.push({ type: 'stole', column, coins });
      } else if (this.monkeyComes()) {
        window.phase = 'monkey';
        window.phaseLeft = balance.monkey.stays;
        this.events.push({ type: 'monkeyCame', column });
      } else {
        this.windows[column] = this.arrival();
        this.events.push({ type: 'arrived', column });
      }
    });
  }

  private monkeyComes(): boolean {
    const { fromTrain, chance } = balance.monkey;
    if (this.monkeyCame || this.rules.train < fromTrain || this.random() >= chance) return false;
    this.monkeyCame = true;
    return true;
  }

  private wait(window: StallWindow, column: number, step: number): void {
    if (this.tutorial || this.pouringColumn === column) return;
    window.passenger.patienceLeft -= step;
    if (window.passenger.patienceLeft > 0) return;
    window.passenger.patienceLeft = 0;
    this.empty(window);
    this.events.push({ type: 'gaveUp', column });
  }

  private sendKettle(column: number): void {
    this.kettleFrom = this.kettle;
    this.kettleTo = column;
    this.kettleTime = this.kettle === column ? balance.kettle.travelTime : 0;
  }

  private updateKettle(step: number): void {
    this.kettleTime = Math.min(balance.kettle.travelTime, this.kettleTime + step);
    const progress = this.kettleTime / balance.kettle.travelTime;
    const eased = 1 - (1 - progress) ** 2;
    this.kettle = this.kettleFrom + (this.kettleTo - this.kettleFrom) * eased;
  }

  private updatePour(step: number): void {
    const hold = this.holds[0];
    if (!hold) return;
    const window = this.windows[hold.column];
    if (window?.phase !== 'waiting' || this.kettleTime < balance.kettle.travelTime) return;
    if (!this.pouring) {
      this.pouring = true;
      window.glass.golden = this.inRush;
      this.events.push({ type: 'pourStarted', column: hold.column });
    }
    pourInto(window.glass, step, this.rules.pourSpeed);
    const { glass } = window;
    if (glass.level >= (glass.golden ? glass.target : 1)) {
      // Forget this finger, so the next passenger's glass does not start filling under it.
      this.stopPouring();
      this.dropActiveHold();
      this.judge(hold.column);
    }
  }

  private updateHelper(step: number): void {
    const { helperEvery } = this.rules;
    if (helperEvery === null || this.tutorial) return;
    this.helperLeft -= step;
    if (this.helperLeft > 0) return;
    // He leaves alone any glass the player has started or is reaching for.
    const free = this.windows
      .map((window, column) => ({ window, column }))
      .filter(({ window, column }) => window.phase === 'waiting' && window.glass.level === 0 && !this.isHeld(column))
      // The Traveller's page is for the player to earn.
      .filter(({ window }) => window.passenger.type !== 'traveller')
      .sort((a, b) => a.window.passenger.patienceLeft - b.window.passenger.patienceLeft)[0];
    if (!free) return;
    this.helperLeft = helperEvery;
    const { window, column } = free;
    window.glass.level = window.glass.target;
    const pay = this.pay('good', window);
    this.coins += pay;
    this.empty(window);
    this.events.push({ type: 'helped', column, pay });
  }

  private isHeld(column: number): boolean {
    return this.holds.some((hold) => hold.column === column);
  }

  private pay(result: PourResult, window: StallWindow): number {
    return Math.round(payFor(result, window.passenger.type, this.rules.tips) * this.rules.pay);
  }

  private updateRush(step: number): void {
    if (!this.inRush) return;
    this.rushLeft = Math.max(0, this.rushLeft - step);
    if (!this.inRush) this.events.push({ type: 'rushEnded' });
  }

  private stopPouring(): number | null {
    const column = this.pouringColumn;
    this.pouring = false;
    if (column !== null) this.events.push({ type: 'pourStopped', column });
    return column;
  }

  private dropActiveHold(): void {
    this.holds.shift();
    const next = this.holds[0];
    if (next) this.sendKettle(next.column);
  }

  private judge(column: number): void {
    const window = this.windows[column];
    if (!window) return;
    const { glass } = window;
    if (glass.golden) glass.level = glass.target;
    const result = glass.golden
      ? 'perfect'
      : judgePour(glass.level, glass.target, glass.toppedUp, this.rules.perfectZone);

    if (this.tutorial && (result === 'over' || result === 'spill')) {
      glass.level = 0;
      this.events.push({ type: 'retried', column });
      return;
    }

    const pay = this.pay(result, window);
    this.coins += pay;
    this.streak = nextStreak(this.streak, result);
    if (result === 'short') {
      // Practice is free: the first glass can still be Perfect.
      glass.toppedUp = !this.tutorial;
    } else {
      this.empty(window);
    }
    this.events.push({ type: 'judged', column, result, pay, streak: this.streak });
    this.chargeRush(result, glass.golden);
    if (this.tutorial && result !== 'short') {
      this.tutorial = false;
      this.events.push({ type: 'tutorialDone' });
    }
  }

  private chargeRush(result: PourResult, golden: boolean): void {
    if (this.streak === 0) this.rushCharge = 0;
    // Golden glasses do not count, or one Rush would feed the next for ever.
    if (result !== 'perfect' || golden) return;
    this.rushCharge += 1;
    if (this.rushCharge < this.rules.rushPerfects) return;
    this.rushCharge = 0;
    this.rushLeft = balance.rush.duration;
    this.events.push({ type: 'rushStarted' });
  }
}
