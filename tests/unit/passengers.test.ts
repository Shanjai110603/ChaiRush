import { describe, expect, it } from 'vitest';
import { pickType } from '../../src/core/passengers';

const everyPick = (train: number) => new Set(Array.from({ length: 200 }, (_, i) => pickType(train, () => i / 200)));

describe('pickType', () => {
  it('introduces passengers a few at a time', () => {
    expect(everyPick(1)).toEqual(new Set(['regular', 'grandmother']));
    expect(everyPick(2)).toEqual(new Set(['regular', 'grandmother', 'student']));
    expect(everyPick(3)).toEqual(new Set(['regular', 'grandmother', 'student', 'hurried']));
  });
});
