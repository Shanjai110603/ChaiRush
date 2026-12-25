import { describe, expect, it } from 'vitest';
import { newProgress } from '../../src/core/progress';
import { migrations, parseSave, SAVE_VERSION, serialise } from '../../src/core/save';

describe('saves', () => {
  it('reads back what it wrote', () => {
    const progress = newProgress();
    progress.train = 9;
    progress.coins = 321;
    progress.tutorialDone = true;
    progress.upgrades.masala = 3;
    progress.pages = 4;
    progress.lastGift = '2026-01-01';
    progress.language = 'ta';
    progress.muted = true;
    expect(parseSave(serialise(progress))).toEqual(progress);
  });

  it.each([null, '', '{', '[]', '7', 'null', '{"train":5}', '{"version":"1"}'])('starts fresh from %s', (text) => {
    expect(parseSave(text)).toEqual(newProgress());
  });

  it('repairs damaged values and keeps the good ones', () => {
    const text = '{"version":1,"train":-4,"coins":"lots","tutorialDone":1,"upgrades":{"spout":99,"helper":2.7}}';
    const progress = parseSave(text);
    expect(progress).toMatchObject({ train: 1, coins: 0, tutorialDone: false });
    expect(progress.upgrades).toMatchObject({ spout: 5, helper: 2, masala: 0 });
  });

  it('keeps a version 1 save through every later version', () => {
    const text =
      '{"version":1,"train":12,"coins":640,"tutorialDone":true,"upgrades":{"spout":2,"masala":1,"benches":0,"friend":0,"helper":1}}';
    expect(parseSave(text)).toMatchObject({ train: 12, coins: 640, tutorialDone: true, upgrades: { spout: 2, helper: 1 } });
    expect(parseSave(text)).toMatchObject({ pages: 0, endingSeen: false, lastGift: null, language: null, muted: false });
  });

  it('reads the known fields of a save from a newer game', () => {
    const text = JSON.stringify({ version: SAVE_VERSION + 3, train: 4, coins: 10, tutorialDone: true, somethingNew: 1 });
    expect(parseSave(text)).toMatchObject({ train: 4, coins: 10 });
  });

  it('counts one version per migration', () => {
    expect(SAVE_VERSION).toBe(migrations.length + 1);
  });
});
