import { describe, expect, it } from 'vitest';
import { extractJson, isJsonObject, numberInRange, parseSuggestions } from '../llm-json';

describe('extractJson', () => {
  it('parses a bare JSON reply', () => {
    expect(extractJson('{"suggestions":["a"]}')).toEqual({ suggestions: ['a'] });
  });

  it('parses a reply wrapped in a code fence', () => {
    expect(extractJson('```json\n{"score": 42}\n```')).toEqual({ score: 42 });
  });

  it('finds the JSON inside a sentence of prose', () => {
    const reply = 'Here are the rewrites:\n{"suggestions": ["one", "two"]}\nHope this helps!';
    expect(extractJson(reply)).toEqual({ suggestions: ['one', 'two'] });
  });

  it('is not confused by brackets and escaped quotes inside strings', () => {
    const reply = 'Sure! {"suggestions": ["use {curly} and ] here", "a \\"quoted\\" one"]} Done.';
    expect(extractJson(reply)).toEqual({
      suggestions: ['use {curly} and ] here', 'a "quoted" one'],
    });
  });

  it('skips a bracketed fragment that is not JSON', () => {
    expect(extractJson('Note {not json} then {"ok": true}')).toEqual({ ok: true });
  });

  it('returns null when the reply holds no complete JSON value', () => {
    expect(extractJson('no json here')).toBeNull();
    expect(extractJson('{"suggestions": ["a"')).toBeNull();
    expect(extractJson('')).toBeNull();
    expect(extractJson(null)).toBeNull();
    expect(extractJson(undefined)).toBeNull();
  });

  it('passes over JSON of the wrong shape to reach the value the caller asked for', () => {
    expect(extractJson('Based on [1]: {"score": 80}', isJsonObject)).toEqual({ score: 80 });
    expect(extractJson('See {"note": 1}, then ["a", "b"]', Array.isArray)).toEqual(['a', 'b']);
  });

  it('does not reach inside a value of the wrong shape', () => {
    expect(extractJson('{"rewrites": ["nested"]}', Array.isArray)).toBeNull();
    expect(extractJson('Reply: {"rewrites": ["nested"]} done', Array.isArray)).toBeNull();
  });
});

describe('parseSuggestions', () => {
  it('reads the suggestions list from an object reply', () => {
    expect(parseSuggestions('{"suggestions": ["first", "second"]}')).toEqual(['first', 'second']);
  });

  it('reads a bare array reply', () => {
    expect(parseSuggestions('["first", "second"]')).toEqual(['first', 'second']);
  });

  it('reads suggestions the model wrapped in prose', () => {
    const reply = 'Here you go:\n```json\n{"suggestions": ["first"]}\n```\nLet me know!';
    expect(parseSuggestions(reply)).toEqual(['first']);
  });

  it('is not thrown off by a bracketed citation ahead of the suggestions', () => {
    expect(parseSuggestions('Based on [1]: {"suggestions": ["first"]}')).toEqual(['first']);
    expect(parseSuggestions('As noted in [1], here they are: ["first", "second"]')).toEqual([
      'first',
      'second',
    ]);
  });

  it('drops entries that are not usable text', () => {
    const reply = '{"suggestions": ["ok", 42, null, {"text": "nested"}, "   ", "  padded  "]}';
    expect(parseSuggestions(reply)).toEqual(['ok', 'padded']);
  });

  it('does not return another list out of a reply that is broken or cut off', () => {
    const unescapedQuotes =
      '{"suggestions": ["He said "no" to it", "v2"], "avoided": ["delve", "leverage"]}';
    expect(parseSuggestions(unescapedQuotes)).toEqual([]);
    expect(parseSuggestions('{"avoided": ["delve", "leverage"], "suggestions": ["v1"')).toEqual([]);
  });

  it('returns nothing when there is no list of suggestions', () => {
    expect(parseSuggestions('{"suggestions": "just one string"}')).toEqual([]);
    expect(parseSuggestions('{"rewrites": ["wrong key"]}')).toEqual([]);
    expect(parseSuggestions('not json')).toEqual([]);
    expect(parseSuggestions(null)).toEqual([]);
  });

  it('applies the length limits', () => {
    const tooShort = 'x'.repeat(10);
    const shortest = 'x'.repeat(11);
    const longest = 'y'.repeat(280);
    const tooLong = 'y'.repeat(281);
    const reply = JSON.stringify({ suggestions: [tooShort, shortest, longest, tooLong] });
    expect(parseSuggestions(reply, { minLength: 11, maxLength: 280 })).toEqual([shortest, longest]);
  });

  it('counts the longest suggestion like X does', () => {
    const link = 'https://example.com/report.'; // 23 and a full stop
    const fits = ['長'.repeat(140), `Read https://example.com/${'a'.repeat(300)}`, `${'x'.repeat(255)} ${link}`];
    const reply = JSON.stringify({ suggestions: ['長'.repeat(141), `${'x'.repeat(256)} ${link}`, ...fits] });
    expect(parseSuggestions(reply, { maxLength: 280 })).toEqual(fits);
  });

  it('stops at maxItems', () => {
    const reply = JSON.stringify({ suggestions: ['a', 'b', 'c', 'd'] });
    expect(parseSuggestions(reply, { maxItems: 2 })).toEqual(['a', 'b']);
  });
});

describe('numberInRange', () => {
  it('accepts a finite number inside the range, bounds included', () => {
    expect(numberInRange(7, 1, 10)).toBe(7);
    expect(numberInRange(1, 1, 10)).toBe(1);
    expect(numberInRange(10, 1, 10)).toBe(10);
  });

  it('rejects a value that is out of range or not a finite number', () => {
    expect(numberInRange(0, 1, 10)).toBeNull();
    expect(numberInRange(11, 1, 10)).toBeNull();
    expect(numberInRange('7', 1, 10)).toBeNull();
    expect(numberInRange(undefined, 1, 10)).toBeNull();
    expect(numberInRange(Number.NaN, 1, 10)).toBeNull();
    expect(numberInRange(Number.POSITIVE_INFINITY, 1, 10)).toBeNull();
  });
});
