import en from '../i18n/en.json';

export type TextKey = keyof typeof en;

export function t(key: TextKey): string {
  return en[key];
}
