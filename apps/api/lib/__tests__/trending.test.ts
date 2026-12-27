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

  it('keeps the lists of the 20 regions asked for last', async () => {
    for (let woeid = 9201; woeid <= 9221; woeid++) await getCachedTrends(woeid);
    upstreamCalls.length = 0;

    await getCachedTrends(9202);
    await getCachedTrends(9201);

    expect(upstreamCalls).toEqual(['9201']);
  });

  describe('when the upstream is down', () => {
    const MINUTE = 60_000;

    beforeEach(() => {
      vi.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
      vi.useRealTimers();
      vi.restoreAllMocks();
    });

    /** Makes the upstream fail from now on, and counts the calls it gets. */
    function failingUpstream(): { calls: number } {
      const upstream = { calls: 0 };
      vi.stubGlobal('fetch', async () => {
        upstream.calls++;
        throw new TypeError('fetch failed');
      });
      return upstream;
    }

    it('asks a failing upstream once, not once per request', async () => {
      const upstream = failingUpstream();

      const first = await getCachedTrends(9101);
      const second = await getCachedTrends(9101);

      expect(upstream.calls).toBe(1);
      expect(first).toMatchObject({ trends: [], woeid: 9101, stale: true });
      expect(second).toMatchObject({ trends: [], woeid: 9101, stale: true });
    });

    it('gives up on an upstream that never answers', async () => {
      // The real limit is seconds long. A short one keeps the test quick.
      const timeout = AbortSignal.timeout.bind(AbortSignal);
      const limit = vi.spyOn(AbortSignal, 'timeout').mockImplementation(() => timeout(20));
      // Like a server that accepts the connection and then goes silent:
      // nothing settles the request except the caller's own time limit.
      vi.stubGlobal('fetch', (_url: string, init?: RequestInit) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(init.signal?.reason));
        }),
      );

      const result = await getCachedTrends(9102);

      expect(result).toMatchObject({ trends: [], stale: true });
      // /api/analyze waits on this lookup, so the real limit has to stay short.
      expect(limit.mock.calls[0]?.[0]).toBeLessThanOrEqual(5_000);
    }, 2_000);

    it('serves the last list while the upstream is down and asks again a minute later', async () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      const fresh = await getCachedTrends(9103);
      expect(fresh.stale).toBe(false);

      vi.setSystemTime(Date.now() + 16 * MINUTE);
      const upstream = failingUpstream();
      const duringOutage = await getCachedTrends(9103);
      await getCachedTrends(9103);

      expect(upstream.calls).toBe(1);
      expect(duringOutage.stale).toBe(true);
      expect(duringOutage.trends.map((t) => t.name)).toEqual(['#Region9103']);
      // The list is from before the outage, and its timestamp says so.
      expect(duringOutage.fetchedAt).toEqual(fresh.fetchedAt);

      vi.setSystemTime(Date.now() + MINUTE + 1);
      await getCachedTrends(9103);
      expect(upstream.calls).toBe(2);
    });

    it('asks the upstream once for requests that arrive together', async () => {
      const upstream = failingUpstream();

      const answers = await Promise.all(Array.from({ length: 50 }, () => getCachedTrends(9106)));

      expect(upstream.calls).toBe(1);
      expect(answers.every((answer) => answer.stale)).toBe(true);
    });

    it('keeps the last list when the upstream answers without one', async () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      await getCachedTrends(9105);

      vi.setSystemTime(Date.now() + 16 * MINUTE);
      vi.stubGlobal('fetch', async () => Response.json({ status: 'error', msg: 'service has shut down' }));
      const answer = await getCachedTrends(9105);

      expect(answer.stale).toBe(true);
      expect(answer.trends.map((t) => t.name)).toEqual(['#Region9105']);
      expect(answer.expiresAt.getTime() - Date.now()).toBe(MINUTE);
    });

    it('keeps a region\'s list when the lookups for other regions fail', async () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      await getCachedTrends(9107);

      vi.setSystemTime(Date.now() + 16 * MINUTE);
      failingUpstream();
      for (let woeid = 9300; woeid < 9325; woeid++) await getCachedTrends(woeid);
      const answer = await getCachedTrends(9107);

      expect(answer.stale).toBe(true);
      expect(answer.trends.map((t) => t.name)).toEqual(['#Region9107']);
    });

    it('goes back to the full cache window once the upstream answers again', async () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      failingUpstream();
      await getCachedTrends(9104);

      vi.setSystemTime(Date.now() + MINUTE + 1);
      const calls: string[] = [];
      vi.stubGlobal('fetch', async () => {
        calls.push('trends');
        return new Response(JSON.stringify({ trends: [{ name: '#Back' }] }));
      });
      const recovered = await getCachedTrends(9104);
      vi.setSystemTime(Date.now() + 10 * MINUTE);
      await getCachedTrends(9104);

      expect(recovered).toMatchObject({ stale: false });
      expect(recovered.trends.map((t) => t.name)).toEqual(['#Back']);
      expect(calls).toEqual(['trends']);
    });
  });
});
