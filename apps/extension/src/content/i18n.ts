import { en, type PanelTexts, type UiKey } from './locales/en';
import { es } from './locales/es';
import { id } from './locales/id';
import { ja } from './locales/ja';
import { ptBR } from './locales/pt-BR';
import { tr } from './locales/tr';
import { zhCN } from './locales/zh-CN';
import type { SignalName } from '@reach/shared-types';

/**
 * Panel languages by language tag, in the order the popup lists them. To add
 * one: copy locales/tr.ts, translate it, and name it here and in `texts`.
 * i18n.test.ts says what is missing.
 *
 * Wording: use the word X shows for the same thing in that language, or the
 * loanword people really type there (DM, repost). Everything else is a short
 * phrase someone would say, not a literal translation.
 */
export const LOCALES = {
  en: 'English',
  es: 'Español',
  id: 'Bahasa Indonesia',
  ja: '日本語',
  'pt-BR': 'Português (Brasil)',
  tr: 'Türkçe',
  'zh-CN': '简体中文',
} as const;
export type Locale = keyof typeof LOCALES;

export const texts: Record<Locale, PanelTexts> = { en, es, id, ja, 'pt-BR': ptBR, tr, 'zh-CN': zhCN };

/** The panel language for a tag: "pt" and "pt-PT" get "pt-BR". Traditional Chinese has no text here yet. */
function toLocale(tag: string | null | undefined): Locale | null {
  const [base, ...rest] = tag?.toLowerCase().split(/[-_]/) ?? [];
  if (base === 'zh' && rest.some((part) => ['hant', 'tw', 'hk', 'mo'].includes(part))) return null;
  return (Object.keys(LOCALES) as Locale[]).find((locale) => locale.split('-')[0] === base) ?? null;
}

/** The user's choice, then the language X itself is shown in, then the browser's. */
function pickLocale(saved?: string): Locale {
  const page = document.documentElement;
  for (const tag of [saved, page.dataset.appLanguage ?? page.lang, ...navigator.languages]) {
    const locale = toLocale(tag);
    if (locale) return locale;
  }
  return 'en';
}

let current = pickLocale();

/** Follow the language chosen in the popup. Calls back when the panel has to redraw. */
export function watchLocale(onChange: () => void): () => void {
  const apply = (saved?: string) => {
    const next = pickLocale(saved);
    if (next === current) return;
    current = next;
    onChange();
  };
  const onStorage = (changes: { [key: string]: chrome.storage.StorageChange }, area: string) => {
    if (area === 'local' && changes.locale) apply(changes.locale.newValue as string | undefined);
  };
  try {
    chrome.storage.local.get('locale', (result) => apply(result.locale as string | undefined));
    chrome.storage.onChanged.addListener(onStorage);
  } catch { /* extension context */ }
  return () => {
    try { chrome.storage.onChanged.removeListener(onStorage); } catch { /* extension context */ }
  };
}

export function getLocale(): Locale {
  return current;
}

export function t(key: UiKey, vars: Record<string, string | number> = {}): string {
  return texts[current].ui[key].replace(/\{(\w+)\}/g, (_, name) => String(vars[name] ?? ''));
}

export function signalName(signal: SignalName): string {
  return texts[current].signals[signal];
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Finds a time like "Tue, 6:00 PM" in an English sentence and writes it the way the panel language does. */
export function timeIn(english: string): string | null {
  const [, day, hour, minute = '0', half] = english.match(/\b(Sun|Mon|Tue|Wed|Thu|Fri|Sat),? (\d+)(?::(\d+))?\s(AM|PM)/) ?? [];
  if (!day) return null;
  const sunday = 1; // 1 January 2023
  return new Date(2023, 0, sunday + WEEKDAYS.indexOf(day), (Number(hour) % 12) + (half === 'PM' ? 12 : 0), Number(minute))
    .toLocaleString(current, { weekday: 'short', hour: 'numeric', minute: '2-digit' });
}

export function scenarioLabel({ id, label }: { id: string; label: string }): string {
  if (id === 'add-image') return t('addImage');
  if (id === 'add-video') return t('addVideo');
  const when = timeIn(label);
  return when ? t('postAt', { when }) : label;
}

export function tipText(english: string): string {
  return texts[current].tips[english] ?? english;
}
