import type { Language } from '../core/progress';

const WAIT = 1500;

/** Each language loads only the letters it needs. All list the Latin file, for numbers and the title. */
const files: Record<Language | 'latin', { family: string; file: string; range: string }> = {
  latin: { family: 'Baloo 2', file: 'baloo-2-latin', range: 'U+0-2FF, U+2000-20CF' },
  en: { family: 'Baloo 2', file: 'baloo-2-latin', range: 'U+0-2FF, U+2000-20CF' },
  hi: { family: 'Baloo 2', file: 'baloo-2-devanagari', range: 'U+900-97F, U+200C-200D, U+25CC' },
  ta: { family: 'Baloo Thambi 2', file: 'baloo-thambi-2-tamil', range: 'U+B82-BFA, U+200C-200D, U+25CC' },
};
const loaded = new Map<string, Promise<void>>();

function load({ family, file, range }: { family: string; file: string; range: string }): Promise<void> {
  const known = loaded.get(file);
  if (known) return known;
  const font = new FontFace(family, `url(${import.meta.env.BASE_URL}assets/fonts/${file}.woff2)`, {
    weight: '400 800',
    unicodeRange: range,
  });
  const done = font.load().then(
    () => void document.fonts.add(font),
    () => undefined,
  );
  loaded.set(file, done);
  return done;
}

/** Loads what a language needs, but never holds the game up for long. */
export async function loadFonts(language: Language): Promise<void> {
  const both = Promise.all([load(files.latin), load(files[language])]);
  await Promise.race([both, new Promise((resolve) => setTimeout(resolve, WAIT))]);
}
