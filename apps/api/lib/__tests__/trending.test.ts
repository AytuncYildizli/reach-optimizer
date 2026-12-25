import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { TrendingTopic } from '@reach/shared-types';
import { checkTrendingAlignment, getCachedTrends } from '../trending';

function trend(name: string, rank = 1): TrendingTopic {
  return { name, keyword: name.replace(/^#/, '').toLowerCase(), rank, tweetVolume: null };
}

describe('checkTrendingAlignment', () => {
  it('matches a trend used as a hashtag or as a whole word', () => {
    const trends = [trend('#OpenAI'), trend('Bitcoin', 2)];

    const hashtag = checkTrendingAlignment('Big day for #openai builders', trends);
    expect(hashtag.isAligned).toBe(true);
    expect(hashtag.matchedTrends.map((t) => t.name)).toEqual(['#OpenAI']);
    expect(hashtag.bonusPoints).toBe(5);

    const word = checkTrendingAlignment('Why is bitcoin up again?', trends);
    expect(word.matchedTrends.map((t) => t.name)).toEqual(['Bitcoin']);
  });

  it('does not match a trend buried inside a longer word', () => {
    const result = checkTrendingAlignment('I love my cartoons', [trend('Art')]);
    expect(result).toEqual({ isAligned: false, matchedTrends: [], bonusPoints: 0 });
  });

  it('does not match a hashtag that only starts with the trend', () => {
    const result = checkTrendingAlignment('love #artist life', [trend('Art')]);
    expect(result.isAligned).toBe(false);
  });

  it('matches a trend that is followed by punctuation or an emoji', () => {
    const trends = [trend('Bitcoin')];
    expect(checkTrendingAlignment('All in on #bitcoin🔥', trends).isAligned).toBe(true);
    expect(checkTrendingAlignment('“Bitcoin” again…', trends).isAligned).toBe(true);
    // These emoji end in an invisible combining mark.
    expect(checkTrendingAlignment('⚡️Bitcoin is back', trends).isAligned).toBe(true);
    expect(checkTrendingAlignment('1️⃣Bitcoin', trends).isAligned).toBe(true);
  });

  it('matches a whole-word use that comes after a use inside another word', () => {
    const result = checkTrendingAlignment('Cartoons are art too', [trend('Art')]);
    expect(result.matchedTrends.map((t) => t.name)).toEqual(['Art']);
  });

  it('skips trends of two characters or fewer', () => {
    const result = checkTrendingAlignment('ai is everywhere', [trend('AI')]);
    expect(result.isAligned).toBe(false);
  });

  it('gives no bonus without text or without trends', () => {
    expect(checkTrendingAlignment('', [trend('Bitcoin')]).bonusPoints).toBe(0);
    expect(checkTrendingAlignment('bitcoin', []).bonusPoints).toBe(0);
  });
});

describe('getCachedTrends', () => {
  let upstreamCalls: string[];

  beforeEach(() => {
    process.env.TWITTER_API_IO_KEY = 'test-key';
    upstreamCalls = [];
    vi.stubGlobal('fetch', async (url: string) => {
      const woeid = new URL(url).searchParams.get('woeid') ?? '';
      upstreamCalls.push(woeid);
      return new Response(JSON.stringify({ trends: [{ name: `#Region${woeid}` }] }));
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.TWITTER_API_IO_KEY;
  });

  it('never serves one region\'s trends for another', async () => {
    const first = await getCachedTrends(9001);
    const second = await getCachedTrends(9002);

    expect(first.woeid).toBe(9001);
    expect(first.trends.map((t) => t.name)).toEqual(['#Region9001']);
    expect(second.woeid).toBe(9002);
    expect(second.trends.map((t) => t.name)).toEqual(['#Region9002']);
  });

  it('answers a repeat request for a region from the cache', async () => {
    await getCachedTrends(9003);
    await getCachedTrends(9004);
    await getCachedTrends(9003);

    expect(upstreamCalls).toEqual(['9003', '9004']);
  });
});
