import en from '../i18n/en.json';

export type TextKey = keyof typeof en;

/** Looks up a text and fills in any `{name}` parts. */
export function t(key: TextKey, values: Record<string, string | number> = {}): string {
  return en[key].replace(/\{(\w+)\}/g, (part, name: string) => String(values[name] ?? part));
}
