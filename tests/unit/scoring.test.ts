import { describe, expect, it } from 'vitest';
import { judgePour, nextStreak, payFor, type PourResult } from '../../src/core/scoring';

const JUST = 0.0001;
const ZONE = 0.04;

describe('judgePour boundaries', () => {
  // The lowest, a middle and the highest target, since float error differs between them.
  describe.each([0.5, 0.7, 0.85])('target %s', (target) => {
    it.each<[string, number, PourResult]>([
      ['on the line', 0, 'perfect'],
      ['perfect, low edge', -0.04, 'perfect'],
      ['perfect, high edge', 0.04, 'perfect'],
      ['just below perfect', -0.04 - JUST, 'good'],
      ['just above perfect', 0.04 + JUST, 'good'],
      ['good, low edge', -0.13, 'good'],
      ['good, high edge', 0.13, 'good'],
      ['just below good', -0.13 - JUST, 'short'],
      ['just above good', 0.13 + JUST, 'over'],
    ])('%s', (_name, offset, expected) => {
      expect(judgePour(target + offset, target, false, ZONE)).toBe(expected);
    });
  });

  it('spills at the brim and not just before it', () => {
    expect(judgePour(1, 0.85, false, ZONE)).toBe('spill');
    expect(judgePour(1 - JUST, 0.85, false, ZONE)).toBe('over');
  });

  it('is short when empty', () => {
    expect(judgePour(0, 0.5, false, ZONE)).toBe('short');
  });

  it('caps a topped-up glass at good and changes nothing else', () => {
    expect(judgePour(0.7, 0.7, true, ZONE)).toBe('good');
    expect(judgePour(0.5, 0.7, true, ZONE)).toBe('short');
    expect(judgePour(0.9, 0.7, true, ZONE)).toBe('over');
    expect(judgePour(1, 0.7, true, ZONE)).toBe('spill');
  });
});

describe('pay and streak', () => {
  it('pays by result', () => {
    expect(payFor('perfect', 'regular')).toBe(18);
    expect(payFor('good', 'regular')).toBe(13);
    expect(payFor('over', 'regular')).toBe(4);
    expect(payFor('spill', 'regular')).toBe(0);
    expect(payFor('short', 'regular')).toBe(0);
  });

  it('pays more by passenger, and only the tip for a grandmother', () => {
    expect(payFor('perfect', 'student')).toBe(22);
    expect(payFor('perfect', 'hurried')).toBe(32);
    expect(payFor('over', 'hurried')).toBe(7);
    expect(payFor('perfect', 'grandmother')).toBe(20);
    expect(payFor('over', 'grandmother')).toBe(4);
  });

  it('raises, keeps or loses the streak', () => {
    expect(nextStreak(3, 'perfect')).toBe(4);
    expect(nextStreak(3, 'good')).toBe(3);
    expect(nextStreak(3, 'short')).toBe(3);
    expect(nextStreak(3, 'over')).toBe(0);
    expect(nextStreak(3, 'spill')).toBe(0);
  });
});
