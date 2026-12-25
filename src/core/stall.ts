import { balance } from '../config/balance';
import { newGlass, pourInto, type Glass } from './pour';
import { judgePour, nextStreak, payFor, type PourResult } from './scoring';

export type WindowPhase = 'arriving' | 'waiting' | 'empty';

export interface StallWindow {
  phase: WindowPhase;
  /** Seconds left in the arriving or empty phase. */
  phaseLeft: number;
  glass: Glass;
}

export type StallEvent =
  | { type: 'arrived'; column: number }
  | { type: 'pourStarted'; column: number }
  | { type: 'pourStopped'; column: number }
  | { type: 'judged'; column: number; result: PourResult; pay: number; streak: number };

interface Hold {
  source: string;
  column: number;
}

/** The counter: three windows, one kettle, and whoever is holding. Knows nothing about drawing. */
export class Stall {
  readonly windows: StallWindow[];
  coins = 0;
  streak = 0;

  /** Kettle position in columns. Fractional while it moves. */
  kettle: number = Math.floor(balance.window.count / 2);
  private kettleFrom = this.kettle;
  private kettleTo = this.kettle;
  private kettleTime: number = balance.kettle.travelTime;

  /** Fingers and keys that are down, oldest first. Only the first one pours. */
  private holds: Hold[] = [];
  private pouring = false;
  private events: StallEvent[] = [];

  constructor(private readonly random: () => number = Math.random) {
    this.windows = Array.from({ length: balance.window.count }, () => this.arrival());
  }

  /** The column receiving tea right now, or null. */
  get pouringColumn(): number | null {
    return this.pouring ? (this.holds[0]?.column ?? null) : null;
  }

  press(source: string, column: number): void {
    if (!this.windows[column] || this.holds.some((hold) => hold.source === source)) return;
    this.holds.push({ source, column });
    if (this.holds.length === 1) this.sendKettle(column);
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
    const events = this.events;
    this.events = [];
    return events;
  }

  private arrival(): StallWindow {
    return { phase: 'arriving', phaseLeft: balance.window.arriveTime, glass: newGlass(this.random) };
  }

  private updateWindows(step: number): void {
    this.windows.forEach((window, column) => {
      if (window.phase === 'waiting') return;
      window.phaseLeft -= step;
      if (window.phaseLeft > 0) return;
      if (window.phase === 'arriving') {
        window.phase = 'waiting';
      } else {
        this.windows[column] = this.arrival();
        this.events.push({ type: 'arrived', column });
      }
    });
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
      this.events.push({ type: 'pourStarted', column: hold.column });
    }
    pourInto(window.glass, step);
    if (window.glass.level >= 1) {
      // Forget this finger, so the next passenger's glass does not start filling under it.
      this.stopPouring();
      this.dropActiveHold();
      this.judge(hold.column);
    }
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
    const result = judgePour(glass.level, glass.target, glass.toppedUp);
    const pay = payFor(result);
    this.coins += pay;
    this.streak = nextStreak(this.streak, result);
    if (result === 'short') {
      glass.toppedUp = true;
    } else {
      window.phase = 'empty';
      window.phaseLeft = balance.window.refillDelay;
    }
    this.events.push({ type: 'judged', column, result, pay, streak: this.streak });
  }
}
