import { balance } from '../config/balance';
import type { Difficulty } from '../config/difficulty';
import { Stall, type StallEvent, type StallOptions } from './stall';

export type TrainPhase = 'arriving' | 'stopped' | 'whistling' | 'leaving' | 'gone';
export type Signal = 'green' | 'amber' | 'red';
export type TrainEvent = StallEvent | { type: 'phase'; phase: TrainPhase };

export interface TrainStats {
  perfect: number;
  good: number;
  over: number;
}

/** One visit of a train: it arrives, stays while the player serves, whistles and leaves. */
export class TrainRun {
  readonly stall: Stall;
  readonly stats: TrainStats = { perfect: 0, good: 0, over: 0 };
  /** The Traveller was served well and gave back a page. */
  pageFound = false;
  phase: TrainPhase = 'arriving';
  /** Seconds until departure. Frozen during the tutorial. */
  timeLeft: number;
  private phaseLeft: number = balance.train.arriveTime;

  constructor(options: StallOptions = {}) {
    this.stall = new Stall(options);
    this.timeLeft = this.stall.rules.stayTime;
  }

  get signal(): Signal {
    if (this.phase !== 'arriving' && this.phase !== 'stopped') return 'red';
    if (this.timeLeft <= balance.train.redAt) return 'red';
    return this.timeLeft <= balance.train.amberAt ? 'amber' : 'green';
  }

  get served(): number {
    return this.stats.perfect + this.stats.good + this.stats.over;
  }

  get stars(): 1 | 2 | 3 {
    return starsFor(this.stats, this.stall.rules);
  }

  press(source: string, column: number): void {
    if (this.phase === 'arriving' || this.phase === 'stopped') this.stall.press(source, column);
  }

  release(source: string): void {
    this.stall.release(source);
  }

  update(seconds: number): TrainEvent[] {
    const step = Math.min(seconds, balance.pour.maxStep);
    if (this.phase === 'gone') return [];
    if (this.phase !== 'stopped') {
      this.phaseLeft -= step;
      return this.phaseLeft > 0 ? [] : [this.nextPhase()];
    }
    const events: TrainEvent[] = this.stall.update(step);
    for (const event of events) {
      if (event.type === 'helped') this.stats.good += 1;
      if (event.type !== 'judged') continue;
      if (event.result in this.stats) this.stats[event.result as keyof TrainStats] += 1;
      const isTraveller = this.stall.windows[event.column]?.passenger.type === 'traveller';
      if (isTraveller && (event.result === 'perfect' || event.result === 'good')) this.pageFound = true;
    }
    if (this.stall.tutorial) return events;
    this.timeLeft = Math.max(0, this.timeLeft - step);
    this.stall.refilling = this.timeLeft > balance.train.lastCall;
    // A glass being poured when time runs out may be finished.
    if (this.timeLeft === 0 && this.stall.pouringColumn === null) {
      this.stall.cancel();
      events.push(this.nextPhase());
    }
    return events;
  }

  private nextPhase(): TrainEvent {
    switch (this.phase) {
      case 'arriving':
        this.phase = 'stopped';
        break;
      case 'stopped':
        this.phase = 'whistling';
        this.phaseLeft = balance.train.whistleTime;
        break;
      case 'whistling':
        this.phase = 'leaving';
        this.phaseLeft = balance.train.leaveTime;
        break;
      default:
        this.phase = 'gone';
    }
    return { type: 'phase', phase: this.phase };
  }
}

/** Every train earns at least one star. */
export function starsFor(stats: TrainStats, { twoStars, threeStars }: Difficulty): 1 | 2 | 3 {
  const { points } = balance.stars;
  const total = stats.perfect * points.perfect + stats.good * points.good + stats.over * points.over;
  if (total >= threeStars) return 3;
  return total >= twoStars ? 2 : 1;
}
