import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it, vi } from 'vitest';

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

let i18n: typeof import('./i18n');

beforeAll(async () => {
  vi.stubGlobal('document', { documentElement: { dataset: {}, lang: 'en' } });
  i18n = await import('./i18n');
});

describe('panel languages', () => {
  it('has every tip of the rules engine in every language', () => {
    const tips = engineTips();
    expect(tips.length).toBeGreaterThan(25);
    for (const [locale, texts] of Object.entries(i18n.tips)) {
      expect(tips.filter((tip) => !texts[tip]), locale).toEqual([]);
      expect(Object.keys(texts).filter((tip) => !tips.includes(tip)), `${locale}, no longer in the engine`).toEqual([]);
    }
  });
});
