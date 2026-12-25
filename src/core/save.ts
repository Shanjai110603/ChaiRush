import { PAGE_COUNT } from '../config/story';
import { MAX_LEVEL, upgradeIds } from '../config/upgrades';
import { languages, newProgress, type Progress } from './progress';

type Data = Record<string, unknown>;

/**
 * One step per format change: `migrations[0]` turns version 1 into version 2, and so on.
 * Never edit a step once it has shipped. Add another.
 */
export const migrations: readonly ((old: Data) => Data)[] = [
  // 1 to 2: recipe pages, the daily visitor and settings.
  (old) => ({ ...old, pages: 0, endingSeen: false, lastGift: null, language: null, muted: false }),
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
  const owned = isData(data.upgrades) ? data.upgrades : {};
  for (const id of upgradeIds) fresh.upgrades[id] = whole(owned[id], 0, MAX_LEVEL, 0);
  return {
    ...fresh,
    train: whole(data.train, 1, Number.MAX_SAFE_INTEGER, fresh.train),
    coins: whole(data.coins, 0, Number.MAX_SAFE_INTEGER, fresh.coins),
    tutorialDone: data.tutorialDone === true,
    pages: whole(data.pages, 0, PAGE_COUNT, 0),
    endingSeen: data.endingSeen === true,
    lastGift: typeof data.lastGift === 'string' ? data.lastGift : null,
    language: languages.find((language) => language === data.language) ?? null,
    muted: data.muted === true,
  };
}

function isData(value: unknown): value is Data {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function whole(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.floor(value)));
}
