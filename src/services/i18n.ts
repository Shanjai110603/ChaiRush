import { languages, type Language } from '../core/progress';
import en from '../i18n/en.json';
import hi from '../i18n/hi.json';
import ta from '../i18n/ta.json';
import { loadFonts } from './fonts';
import { progress, save } from './progress';

export type TextKey = keyof typeof en;

const texts: Record<Language, Record<TextKey, string>> = { en, ta, hi };

function browserLanguage(): Language {
  const wanted = navigator.languages.map((tag) => tag.slice(0, 2));
  return wanted.map((tag) => languages.find((language) => language === tag)).find((found) => found) ?? 'en';
}

let current: Language = progress.language ?? browserLanguage();
document.documentElement.lang = current;

export function language(): Language {
  return current;
}

/** Switches to the next language and remembers it. Wait for it before drawing text again. */
export async function nextLanguage(): Promise<void> {
  current = languages[(languages.indexOf(current) + 1) % languages.length] ?? 'en';
  progress.language = current;
  save();
  document.documentElement.lang = current;
  await loadFonts(current);
}

/** Looks up a text and fills in any `{name}` parts. */
export function t(key: TextKey, values: Record<string, string | number> = {}): string {
  return texts[current][key].replace(/\{(\w+)\}/g, (part, name: string) => String(values[name] ?? part));
}
