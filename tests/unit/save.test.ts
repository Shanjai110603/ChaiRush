import { describe, expect, it } from 'vitest';
import { newProgress } from '../../src/core/progress';
import { migrations, parseSave, SAVE_VERSION, serialise } from '../../src/core/save';

describe('saves', () => {
  it('reads back what it wrote', () => {
    const progress = newProgress();
    Object.assign(progress, { day: 9, time: 'evening', notes: 2, homecomings: 40, found: [1, 3], taught: true, language: 'ta', muted: true });
    progress.trinkets = ['flower', 'key'];
    progress.moments = ['student1'];
    progress.away = [{ glass: { id: 7, kind: 'two', trips: 3 }, look: 'guard', back: 9, trinket: 'bell' }];
    progress.nextId = 8;
    progress.daily = { date: '2026-1-1', result: 'x' };
    expect(parseSave(serialise(progress))).toEqual(progress);
  });

  it.each([null, '', '{', '[]', '7', 'null', '{"day":5}', '{"version":"1"}'])('starts fresh from %s', (text) => {
    expect(parseSave(text)).toEqual(newProgress());
  });

  it('repairs damaged values and always leaves something to play with', () => {
    const text = `{"version":3,"day":-4,"time":"evening","shelf":[{"kind":"gold","id":1},7],"away":"x","notes":99,"trinkets":["flower","flower","crown"]}`;
    const progress = parseSave(text);
    expect(progress).toMatchObject({ day: 1, time: 'morning', notes: 7, trinkets: ['flower'], away: [] });
    expect(progress.shelf).toHaveLength(5);
  });

  it('starts the new story for players of the old game, and keeps their settings', () => {
    const old = '{"version":2,"train":12,"coins":640,"tutorialDone":true,"language":"hi","muted":true,"pages":4}';
    expect(parseSave(old)).toEqual({ ...newProgress(), language: 'hi', muted: true });
    expect(parseSave('{"version":1,"train":3,"coins":5}')).toEqual(newProgress());
  });

  it('counts one version per migration', () => {
    expect(SAVE_VERSION).toBe(migrations.length + 1);
  });
});
