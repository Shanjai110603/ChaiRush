import { glassStyles, type GlassKind } from '../config/glasses';
import { noteDays, trinkets, type Trinket } from '../config/journey';
import { lives, looks, type LifeId, type Look } from '../config/people';
import { languages, newProgress, type Away, type Glass, type Progress } from './progress';

type Data = Record<string, unknown>;

/**
 * One step per format change: `migrations[0]` turns version 1 into version 2, and so on.
 * Never edit a step once it has shipped. Add another.
 */
export const migrations: readonly ((old: Data) => Data)[] = [
  // 1 to 2: recipe pages, the daily visitor and settings.
  (old) => ({ ...old, pages: 0, endingSeen: false, lastGift: null, language: null, muted: false }),
  // 2 to 3: the rebuilt game. Trains and coins mean nothing here, so the story starts fresh and settings stay.
  (old) => ({ ...newProgress(), language: old.language, muted: old.muted }),
];

export const SAVE_VERSION = migrations.length + 1;

export function serialise(progress: Progress): string {
  return JSON.stringify({ version: SAVE_VERSION, ...progress });
}

/** Reads a save of any version. Anything missing or damaged falls back to a fresh value. */
export function parseSave(text: string | null): Progress {
  const fresh = newProgress();
  if (text === null) return fresh;
  let data: Data;
  try {
    const parsed: unknown = JSON.parse(text);
    if (!isData(parsed) || typeof parsed.version !== 'number') return fresh;
    // A save from a newer game (an old tab, say) is read for the fields this one knows.
    data = migrations.slice(Math.max(0, parsed.version - 1)).reduce((old, step) => step(old), parsed);
  } catch {
    return fresh;
  }
  const shelf = listOf(data.shelf, readGlass);
  const away = listOf(data.away, readAway);
  // A save without a single glass cannot be played.
  const hasGlasses = shelf.length + away.length > 0;
  const ids = [...shelf, ...away.map(({ glass }) => glass)].map(({ id }) => id);
  const daily = isData(data.daily) ? data.daily : null;
  return {
    day: whole(data.day, 1, fresh.day),
    time: data.time === 'evening' && away.length > 0 ? 'evening' : 'morning',
    shelf: hasGlasses ? shelf : fresh.shelf,
    away,
    nextId: Math.max(whole(data.nextId, 0, fresh.nextId), fresh.nextId, ...ids.map((id) => id + 1)),
    trinkets: known(data.trinkets, trinkets),
    notes: Math.min(noteDays.length, whole(data.notes, 0, 0)),
    found: listOf(data.found, (value) => (typeof value === 'number' ? value : null)),
    moments: known(data.moments, lives.map(({ id }) => id)) satisfies LifeId[],
    homecomings: whole(data.homecomings, 0, 0),
    taught: data.taught === true,
    taughtEvening: data.taughtEvening === true,
    ended: data.ended === true,
    daily:
      typeof daily?.date === 'string' && typeof daily.result === 'string'
        ? { date: daily.date, result: daily.result }
        : null,
    language: languages.find((language) => language === data.language) ?? null,
    muted: data.muted === true,
  };
}

function isData(value: unknown): value is Data {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function whole(value: unknown, min: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.floor(value));
}

function listOf<T>(value: unknown, read: (item: unknown) => T | null): T[] {
  return Array.isArray(value) ? value.map(read).filter((item) => item !== null) : [];
}

/** Keeps the entries that are still in the game, once each. */
function known<T extends string>(value: unknown, all: readonly T[]): T[] {
  return Array.isArray(value) ? all.filter((name) => value.includes(name)) : [];
}

function readGlass(value: unknown): Glass | null {
  if (!isData(value) || typeof value.kind !== 'string' || !(value.kind in glassStyles)) return null;
  if (typeof value.id !== 'number') return null;
  return { id: value.id, kind: value.kind as GlassKind, trips: whole(value.trips, 0, 0) };
}

function readAway(value: unknown): Away | null {
  if (!isData(value)) return null;
  const glass = readGlass(value.glass);
  if (!glass) return null;
  const look = typeof value.look === 'string' && value.look in looks ? (value.look as Look) : 'uncle';
  const trinket = trinkets.find((name) => name === value.trinket) ?? null;
  return { glass, look, back: whole(value.back, 1, 1), trinket: trinket satisfies Trinket | null };
}
