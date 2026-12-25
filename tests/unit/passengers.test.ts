import { describe, expect, it } from 'vitest';
import type { PassengerType } from '../../src/config/passengers';
import { pickType } from '../../src/core/passengers';

const everyPick = (train: number, seen = new Map<PassengerType, number>()) =>
  new Set(Array.from({ length: 200 }, (_, i) => pickType(train, seen, () => i / 200)));

describe('pickType', () => {
  it('introduces passengers a few at a time', () => {
    expect(everyPick(1)).toEqual(new Set(['regular', 'grandmother']));
    expect(everyPick(2)).toEqual(new Set(['regular', 'grandmother', 'student', 'traveller']));
    expect(everyPick(3).size).toBe(5);
  });

  it('allows one Traveller per train', () => {
    expect(everyPick(3, new Map([['traveller', 1]])).has('traveller')).toBe(false);
  });
});
