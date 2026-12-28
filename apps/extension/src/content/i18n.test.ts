import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';

const ENGINE = fileURLToPath(new URL('../../../../packages/rules-engine/src/signals/', import.meta.url));

/** Every tip the rules engine can give, read from its source. */
function engineTips(): string[] {
  const source = readdirSync(ENGINE).filter((name) => name.endsWith('.ts')).map((name) => readFileSync(ENGINE + name, 'utf8')).join('\n');
  const places = [
    ...source.matchAll(/suggestionWhen(?:Low|High):([\s\S]*?)(?=\n\s*\w+:|\n\s*\}\))/g),
    ...source.matchAll(/const ADVICE[^{]*\{([\s\S]*?)\n\};/g),
  ];
  return places
    .flatMap(([, code]) => code!.match(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"/g) ?? [])
    .map((literal) => literal.slice(1, -1).replace(/\\(.)/g, '$1'));
}

/** Loads the texts on a page that X shows in this language, in a browser with these languages. */
async function load(pageLanguage = 'en', browserLanguages: string[] = []) {
  vi.stubGlobal('document', { documentElement: { dataset: { appLanguage: pageLanguage }, lang: '' } });
  vi.stubGlobal('navigator', { languages: browserLanguages });
  vi.resetModules();
  return import('./i18n');
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('panel languages', () => {
  it('has every tip of the rules engine in every language', async () => {
    const { texts } = await load();
    const tips = engineTips();
    expect(tips.length).toBeGreaterThan(25);
    for (const [locale, { tips: translated }] of Object.entries(texts)) {
      if (locale === 'en') continue;
      expect(tips.filter((tip) => !translated[tip]), locale).toEqual([]);
      expect(Object.keys(translated).filter((tip) => !tips.includes(tip)), `${locale}, no longer in the engine`).toEqual([]);
    }
  });

  it('fills in the same values as the English text in every language', async () => {
    const { texts } = await load();
    const values = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort().join();
    for (const [locale, { ui }] of Object.entries(texts)) {
      for (const [key, text] of Object.entries(ui)) {
        expect(text.trim(), `${locale} ${key}`).not.toBe('');
        expect(values(text), `${locale} ${key}`).toBe(values(texts.en.ui[key as keyof typeof ui]));
      }
    }
  });

  it('keeps the ad labels in English, because the engine knows no others', async () => {
    const { texts } = await load();
    const tip = engineTips().find((text) => text.includes('#ad'))!;
    for (const [locale, { tips }] of Object.entries(texts)) {
      if (locale === 'en') continue;
      expect(tips[tip], locale).toContain('#ad');
      expect(tips[tip], locale).toContain('(sponsored)');
    }
  });
});

describe('the language the panel opens in', () => {
  it.each([
    ['the language of X', 'ja', ['en-US'], 'ja'],
    ['Brazilian Portuguese for any Portuguese', 'pt', [], 'pt-BR'],
    ['Simplified Chinese', 'zh-CN', [], 'zh-CN'],
    ['English for Traditional Chinese, which has no text', 'zh-Hant', ['zh-TW', 'en-US'], 'en'],
    ['the next language of the browser when X shows one the panel does not have', 'de', ['de-DE', 'es-MX', 'en'], 'es'],
    ['English when nothing fits', 'de', ['de-DE'], 'en'],
  ])('is %s', async (_name, page, browser, expected) => {
    expect((await load(page, browser)).getLocale()).toBe(expected);
  });
});
