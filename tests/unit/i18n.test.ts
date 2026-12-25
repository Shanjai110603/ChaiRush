import { describe, expect, it } from 'vitest';
import en from '../../src/i18n/en.json';
import hi from '../../src/i18n/hi.json';
import ta from '../../src/i18n/ta.json';

describe.each([
  ['Tamil', ta],
  ['Hindi', hi],
])('%s texts', (_name, texts) => {
  it('has the same keys as English, with none empty', () => {
    expect(Object.keys(texts).sort()).toEqual(Object.keys(en).sort());
    expect(Object.values(texts).filter((text) => text.trim() === '')).toEqual([]);
  });

  it('keeps the fill-in parts', () => {
    const parts = (text: string) => [...(text.match(/\{\w+\}/g) ?? [])].sort();
    for (const key of Object.keys(en) as (keyof typeof en)[]) expect(parts(texts[key]), key).toEqual(parts(en[key]));
  });
});
