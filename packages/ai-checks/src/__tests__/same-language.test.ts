import { describe, expect, it } from 'vitest';
import { buildHookSuggestionsPrompt } from '../prompts/hook-suggestions';
import { SAME_LANGUAGE } from '../prompts/same-language';

describe('rewrite language', () => {
  it.each([
    'Probé tres diseños durante una semana y ganó el más simple.',
    'Ich habe drei Layouts getestet, das schlichteste hat gewonnen.',
    '3つのレイアウトを試したら、一番シンプルなものが勝った。',
    'Üç farklı düzeni denedim, en sade olan kazandı.',
    'I tested three layouts and the plainest one won.',
  ])('names no language for %j', (text) => {
    const { system, user } = buildHookSuggestionsPrompt(text);
    expect(system).toContain(SAME_LANGUAGE);
    expect(system + user).not.toMatch(/write in (turkish|english)/i);
  });
});
