import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const db = vi.hoisted(() => ({ findMany: vi.fn(), create: vi.fn() }));
vi.mock('@lib/db', () => ({
  prisma: { trackedTweet: { findMany: db.findMany }, tweetMetric: { create: db.create } },
}));

import { GET } from './route';

const REPORTED = {
  like_count: 3,
  retweet_count: 1,
  reply_count: 2,
  quote_count: 0,
  bookmark_count: 0,
  impression_count: 400,
};

function reported(metrics: object = REPORTED): Response {
  return Response.json({ data: { public_metrics: metrics } });
}

/** Tracked posts with the post ids "1000", "1001", ... */
function posts(count: number) {
  return Array.from({ length: count }, (_, i) => ({ id: `row-${i}`, xTweetId: String(1000 + i), reachScore: 50 }));
}

/** Gives the cron this many tracked posts to refresh. */
function trackPosts(count: number): void {
  db.findMany.mockResolvedValue(posts(count));
}

/** Stands in for the metrics provider. Returns the post ids it was asked for, in order. */
function provider(answer: (postId: string, call: number) => Response | Promise<Response>): string[] {
  const asked: string[] = [];
  vi.stubGlobal('fetch', async (url: string | URL) => {
    const postId = new URL(String(url)).searchParams.get('tweet_id') ?? '';
    asked.push(postId);
    return answer(postId, asked.length);
  });
  return asked;
}

function down(): never {
  throw new TypeError('fetch failed');
}

async function runCron(): Promise<{ status: number; body: Record<string, unknown> }> {
  const response = await GET(new NextRequest('https://api.test/api/cron/fetch-metrics'));
  return { status: response.status, body: await response.json() };
}

describe('GET /api/cron/fetch-metrics', () => {
  beforeEach(() => {
    process.env.TWITTER_API_IO_KEY = 'test-key';
    db.findMany.mockReset();
    db.create.mockReset().mockResolvedValue({});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'log').mockImplementation(() => {});
    // A run starts at a random post. These tests start at the first one unless they say otherwise.
    vi.spyOn(Math, 'random').mockReturnValue(0);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    delete process.env.TWITTER_API_IO_KEY;
  });

  it('stores the counts the provider reports, zeros included', async () => {
    trackPosts(1);
    provider(() => reported());

    const { status, body } = await runCron();

    expect(status).toBe(200);
    expect(body).toMatchObject({ success: true, updated: 1 });
    expect(db.create).toHaveBeenCalledWith({
      data: {
        trackedTweetId: 'row-0',
        likes: 3,
        retweets: 1,
        replies: 2,
        quotes: 0,
        bookmarks: 0,
        views: 400,
        velocityScore: 1.5,
      },
    });
  });

  it('does not store a count the provider left out', async () => {
    trackPosts(1);
    provider(() => reported({ like_count: 3, retweet_count: 1 }));

    const { status, body } = await runCron();

    expect(db.create).not.toHaveBeenCalled();
    expect(status).toBe(200);
    expect(body).toMatchObject({ success: true, updated: 0, missing: 1, failed: 0 });
  });

  it.each([
    ['a negative count', -1],
    ['a fraction', 1.5],
    ['a number too large to be exact', 2 ** 60],
    ['text', '3'],
  ])('does not store %s', async (_name, likes) => {
    trackPosts(1);
    provider(() => reported({ ...REPORTED, like_count: likes }));

    const { body } = await runCron();

    expect(db.create).not.toHaveBeenCalled();
    expect(body).toMatchObject({ updated: 0, missing: 1 });
  });

  it('reports a failure when no post could be fetched', async () => {
    trackPosts(2);
    provider(down);

    const { status, body } = await runCron();

    expect(status).toBe(502);
    expect(body).toMatchObject({ success: false, updated: 0, failed: 2 });
  });

  it('stops asking a provider that keeps failing', async () => {
    trackPosts(10);
    const asked = provider(down);

    const { body } = await runCron();

    expect(asked).toEqual(['1000', '1001', '1002']);
    expect(body).toMatchObject({ failed: 3, skipped: 7 });
  });

  it('keeps going when single lookups fail between good ones', async () => {
    trackPosts(6);
    const asked = provider((_postId, call) => (call % 2 === 1 ? down() : reported()));

    const { status, body } = await runCron();

    expect(asked).toHaveLength(6);
    expect(status).toBe(200);
    expect(body).toMatchObject({ success: true, updated: 3, failed: 3, skipped: 0 });
  });

  it('takes an error message sent with status 200 for a failure', async () => {
    trackPosts(10);
    const asked = provider(() => Response.json({ status: 'error', msg: 'service has shut down' }));

    const { status, body } = await runCron();

    expect(asked).toHaveLength(3);
    expect(status).toBe(502);
    expect(body).toMatchObject({ success: false, updated: 0, missing: 0, failed: 3, skipped: 7 });
  });

  it('goes on past posts that fail in a row once a lookup has worked', async () => {
    trackPosts(6);
    // The provider rejects the same three posts on every run.
    const rejected = ['1001', '1002', '1003'];
    const asked = provider((postId) => (rejected.includes(postId) ? new Response('{}', { status: 400 }) : reported()));

    const { status, body } = await runCron();

    expect(asked).toHaveLength(6);
    expect(status).toBe(200);
    expect(body).toMatchObject({ success: true, updated: 3, failed: 3, skipped: 0 });
  });

  it('starts at a different post each run, so the same posts are not the ones left out every time', async () => {
    vi.mocked(Math.random).mockReturnValue(0.5);
    trackPosts(6);
    const asked = provider(() => reported());

    await runCron();

    expect(asked).toEqual(['1003', '1004', '1005', '1000', '1001', '1002']);
  });

  it('treats a post the provider does not know as missing, not as an outage', async () => {
    trackPosts(5);
    const asked = provider(() => new Response('{}', { status: 404 }));

    const { status, body } = await runCron();

    expect(asked).toHaveLength(5);
    expect(status).toBe(200);
    expect(body).toMatchObject({ success: true, updated: 0, missing: 5, failed: 0 });
  });

  it('gives up on a provider that never answers', async () => {
    // The real limit is seconds long. A short one keeps the test quick.
    const timeout = AbortSignal.timeout.bind(AbortSignal);
    vi.spyOn(AbortSignal, 'timeout').mockImplementation(() => timeout(20));
    trackPosts(1);
    // Like a server that accepts the connection and then goes silent:
    // nothing settles the request except the caller's own time limit.
    vi.stubGlobal('fetch', (_url: string, init?: RequestInit) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(init.signal?.reason));
      }),
    );

    const { status, body } = await runCron();

    expect(status).toBe(502);
    expect(body).toMatchObject({ success: false, failed: 1 });
  }, 2_000);

  it('leaves the rest for the next run when its time is used up', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    trackPosts(5);
    // Each lookup takes 20 seconds, so three of them use up the run.
    const asked = provider(() => {
      vi.setSystemTime(Date.now() + 20_000);
      return reported();
    });

    const { status, body } = await runCron();

    expect(asked).toEqual(['1000', '1001', '1002']);
    expect(status).toBe(200);
    expect(body).toMatchObject({ success: true, updated: 3, skipped: 2 });
  });

  it('counts the time the database took against the run', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    db.findMany.mockImplementation(async () => {
      vi.setSystemTime(Date.now() + 40_000);
      return posts(10);
    });
    const asked = provider(() => {
      vi.setSystemTime(Date.now() + 2_000);
      return reported();
    });

    const { body } = await runCron();

    expect(asked).toHaveLength(3);
    expect(body).toMatchObject({ updated: 3, skipped: 7 });
  });
});
