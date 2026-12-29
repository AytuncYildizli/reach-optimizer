import { describe, expect, it } from 'vitest';
import {
  MAX_DRAFT_CHARS,
  boundedInt,
  boundedString,
  draftText,
  mediaType,
  parseAnalyzeRequest,
  readJsonObject,
} from '../validation';

/** Stands in for a request whose body is the given raw text. */
function requestWithBody(raw: string) {
  return { json: async (): Promise<unknown> => JSON.parse(raw) };
}

describe('readJsonObject', () => {
  it('returns a JSON object body', async () => {
    expect(await readJsonObject(requestWithBody('{"content":"hi"}'))).toEqual({ content: 'hi' });
  });

  it('returns null for a body that is not a JSON object', async () => {
    expect(await readJsonObject(requestWithBody('not json'))).toBeNull();
    expect(await readJsonObject(requestWithBody(''))).toBeNull();
    expect(await readJsonObject(requestWithBody('null'))).toBeNull();
    expect(await readJsonObject(requestWithBody('[1, 2]'))).toBeNull();
    expect(await readJsonObject(requestWithBody('"text"'))).toBeNull();
    expect(await readJsonObject(requestWithBody('42'))).toBeNull();
  });
});

describe('draftText', () => {
  it('accepts a draft up to the length limit', () => {
    expect(draftText('A real draft.')).toBe('A real draft.');
    expect(draftText('x'.repeat(MAX_DRAFT_CHARS))).toHaveLength(MAX_DRAFT_CHARS);
  });

  it('rejects text that is missing, blank, too long, or not a string', () => {
    expect(draftText(undefined)).toBeNull();
    expect(draftText('')).toBeNull();
    expect(draftText('   \n ')).toBeNull();
    expect(draftText('x'.repeat(MAX_DRAFT_CHARS + 1))).toBeNull();
    expect(draftText(12345)).toBeNull();
    expect(draftText(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'])).toBeNull();
    expect(draftText({ length: 50 })).toBeNull();
  });

  it('applies a minimum length to the trimmed text', () => {
    expect(draftText('  short  ', 10)).toBeNull();
    expect(draftText('long enough', 10)).toBe('long enough');
  });
});

describe('field parsers', () => {
  it('accepts only known media types', () => {
    expect(mediaType('video')).toBe('video');
    expect(mediaType('poll')).toBe('poll');
    expect(mediaType('hologram')).toBeUndefined();
    expect(mediaType(undefined)).toBeUndefined();
    expect(mediaType(1)).toBeUndefined();
  });

  it('cuts a string to the limit and ignores other types', () => {
    expect(boundedString('abcdef', 3)).toBe('abc');
    expect(boundedString('ab', 3)).toBe('ab');
    expect(boundedString(123, 3)).toBeUndefined();
    expect(boundedString(null, 3)).toBeUndefined();
  });

  it('rounds and clamps a finite number, and rejects anything else', () => {
    expect(boundedInt(72.6, 0, 100)).toBe(73);
    expect(boundedInt(-5, 0, 100)).toBe(0);
    expect(boundedInt(250, 0, 100)).toBe(100);
    expect(boundedInt('72', 0, 100)).toBeNull();
    expect(boundedInt(Number.POSITIVE_INFINITY, 0, 100)).toBeNull();
    expect(boundedInt(Number.NaN, 0, 100)).toBeNull();
    expect(boundedInt(undefined, 0, 100)).toBeNull();
  });
});

describe('parseAnalyzeRequest', () => {
  it('builds the engine input from a full request', () => {
    const parsed = parseAnalyzeRequest({
      content: 'Shipping the new billing flow today.',
      platform: 'x',
      isThread: false,
      hasMedia: true,
      mediaType: 'video',
      isQuoteTweet: true,
      quotedText: 'the quoted post',
      quotedMediaType: 'image',
      postsToday: 3,
    });

    expect(parsed).toEqual({
      ok: true,
      value: {
        text: 'Shipping the new billing flow today.',
        platform: 'x',
        isThread: false,
        hasMedia: true,
        mediaType: 'video',
        isQuoteTweet: true,
        quotedText: 'the quoted post',
        quotedMediaType: 'image',
        postsToday: 3,
      },
    });
  });

  it('falls back to safe defaults for fields of the wrong type', () => {
    const parsed = parseAnalyzeRequest({
      content: 'Shipping the new billing flow today.',
      platform: 'myspace',
      isThread: 'yes',
      hasMedia: 1,
      mediaType: 'hologram',
      isQuoteTweet: 'true',
      quotedText: 12345,
      quotedMediaType: null,
      postsToday: 'many',
    });

    expect(parsed).toEqual({
      ok: true,
      value: {
        text: 'Shipping the new billing flow today.',
        platform: 'x',
        isThread: false,
        hasMedia: false,
        mediaType: undefined,
        isQuoteTweet: false,
        quotedText: undefined,
        quotedMediaType: undefined,
        postsToday: undefined,
      },
    });
  });

  it('rejects a request without usable content', () => {
    expect(parseAnalyzeRequest(null).ok).toBe(false);
    expect(parseAnalyzeRequest({}).ok).toBe(false);
    expect(parseAnalyzeRequest({ content: 12345 }).ok).toBe(false);
    expect(parseAnalyzeRequest({ content: 'x'.repeat(MAX_DRAFT_CHARS + 1) }).ok).toBe(false);
  });
});
