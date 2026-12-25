import { describe, expect, it } from 'vitest';
import {
  MAX_DRAFT_CHARS,
  boundedInt,
  boundedString,
  draftText,
  mediaType,
  parseAnalyzeRequest,
  parseTrackRequest,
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

describe('parseTrackRequest', () => {
  const valid = {
    tweetUrl: 'https://x.com/home',
    content: 'Shipping the new billing flow today.',
    reachScore: 72,
  };

  it('accepts a post tracked from the home timeline', () => {
    expect(parseTrackRequest(valid)).toEqual({
      ok: true,
      value: {
        tweetUrl: 'https://x.com/home',
        xTweetId: null,
        content: 'Shipping the new billing flow today.',
        reachScore: 72,
        predictedReach: null,
        optimized: true,
      },
    });
  });

  it('reads the status id from a permalink', () => {
    const parsed = parseTrackRequest({
      ...valid,
      tweetUrl: 'https://twitter.com/ada/status/1850000000000000001?s=20',
    });
    expect(parsed.ok && parsed.value.xTweetId).toBe('1850000000000000001');
  });

  it('drops the query string, so a draft in the address cannot get the post refused', () => {
    // Extension builds up to 4.2.1 send the full address, draft included.
    const draft = encodeURIComponent('नमस्ते '.repeat(60));
    const parsed = parseTrackRequest({
      ...valid,
      tweetUrl: `https://x.com/intent/post?text=${draft}#top`,
    });
    expect(parsed.ok && parsed.value.tweetUrl).toBe('https://x.com/intent/post');
  });

  it('does not read a status id out of the query string', () => {
    const parsed = parseTrackRequest({
      ...valid,
      tweetUrl: 'https://x.com/home?next=/ada/status/123',
    });
    expect(parsed.ok && parsed.value.xTweetId).toBeNull();
  });

  it('stores scores as integers inside their column ranges', () => {
    const parsed = parseTrackRequest({
      ...valid,
      reachScore: 72.6,
      predictedReach: 1234.4,
      optimized: false,
    });
    expect(parsed).toMatchObject({
      ok: true,
      value: { reachScore: 73, predictedReach: 1234, optimized: false },
    });

    const clamped = parseTrackRequest({ ...valid, reachScore: 400, predictedReach: -9 });
    expect(clamped).toMatchObject({ ok: true, value: { reachScore: 100, predictedReach: 0 } });
  });

  it('ignores a predicted reach that is not a number', () => {
    const parsed = parseTrackRequest({ ...valid, predictedReach: 'lots' });
    expect(parsed).toMatchObject({ ok: true, value: { predictedReach: null } });
  });

  it('rejects a URL that is not an https X or Twitter address', () => {
    for (const tweetUrl of [
      undefined,
      'javascript:alert(1)',
      'http://x.com/home',
      'https://evil.example/x.com/status/1',
      'https://notx.com/home',
      'https://x.com.evil.example/home',
      `https://x.com/${'a'.repeat(3000)}`,
    ]) {
      expect(parseTrackRequest({ ...valid, tweetUrl }).ok).toBe(false);
    }
  });

  it('rejects a missing score, missing content, or a missing body', () => {
    expect(parseTrackRequest({ ...valid, reachScore: '72' }).ok).toBe(false);
    expect(parseTrackRequest({ ...valid, reachScore: undefined }).ok).toBe(false);
    expect(parseTrackRequest({ ...valid, content: '' }).ok).toBe(false);
    expect(parseTrackRequest(null).ok).toBe(false);
  });
});
