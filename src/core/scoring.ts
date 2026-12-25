import { balance } from '../config/balance';
import { passengerKinds, type PassengerType } from '../config/passengers';

export type PourResult = 'perfect' | 'good' | 'short' | 'over' | 'spill';

/** Absorbs floating point error, so 0.7 + 0.04 counts as exactly on the edge. */
const EPSILON = 1e-9;

/** Judges a glass at the moment the player lets go. */
export function judgePour(level: number, target: number, toppedUp: boolean, perfectZone: number): PourResult {
  const { goodZone } = balance.pour;
  if (level >= 1 - EPSILON) return 'spill';
  const offset = level - target;
  if (offset < -goodZone - EPSILON) return 'short';
  if (offset > goodZone + EPSILON) return 'over';
  if (Math.abs(offset) <= perfectZone + EPSILON && !toppedUp) return 'perfect';
  return 'good';
}

/** Coins for a result, tip included. */
export function payFor(result: PourResult, type: PassengerType, tips = 1): number {
  const { perfectTip, goodTip, overShare } = balance.pay;
  const kind = passengerKinds[type];
  const base = balance.pay.base * kind.pay;
  const tip = kind.pay * kind.tip * tips;
  switch (result) {
    case 'perfect':
      return Math.round(base + perfectTip * tip);
    case 'good':
      return Math.round(base + goodTip * tip);
    case 'over':
      return Math.round(base * overShare);
    case 'short':
    case 'spill':
      return 0;
  }
}

export function nextStreak(streak: number, result: PourResult): number {
  switch (result) {
    case 'perfect':
      return streak + 1;
    case 'good':
    case 'short':
      return streak;
    case 'over':
    case 'spill':
      return 0;
  }
}
