import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const db = vi.hoisted(() => ({ findUnique: vi.fn(), findFirst: vi.fn(), create: vi.fn() }));
vi.mock('@lib/db', () => ({
  prisma: { user: { findUnique: db.findUnique }, trackedTweet: { findFirst: db.findFirst, create: db.create } },
}));
vi.mock('@lib/auth', () => ({ verifyToken: async () => ({ userId: 'user-1' }) }));

import { POST } from './route';

async function track(tweetUrl: string) {
  const response = await POST(
    new NextRequest('https://api.test/api/tweets/track', {
      method: 'POST',
      headers: { Authorization: 'Bearer token' },
      body: JSON.stringify({ tweetUrl, content: 'Shipping the new billing flow today.', reachScore: 72 }),
    }),
  );
  return { status: response.status, body: await response.json() };
}

/** The post ID X gives to a post made at this moment. */
const idAt = (ms: number) => String(BigInt(ms - 1_288_834_974_657) << 22n);

describe('POST /api/tweets/track', () => {
  beforeEach(() => {
    db.findUnique.mockReset().mockResolvedValue({ xUsername: 'Ada_L' });
    db.findFirst.mockReset().mockResolvedValue(null);
    db.create.mockReset().mockImplementation(async ({ data }: { data: object }) => ({ id: 'row-1', ...data }));
  });

  it('stores an own post with the time it was made', async () => {
    const madeAt = Date.now() - 3 * 24 * 60 * 60 * 1000;

    const { status } = await track(`https://x.com/ada_l/status/${idAt(madeAt)}?s=20`);

    expect(status).toBe(200);
    expect(db.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ userId: 'user-1', xTweetId: idAt(madeAt), postedAt: new Date(madeAt) }),
    });
  });

  it('keeps one row for a post that two tabs report', async () => {
    db.findFirst.mockResolvedValue({ id: 'row-0', tweetUrl: 'https://x.com/Ada_L/status/1', reachScore: 60 });

    const { status, body } = await track(`https://x.com/Ada_L/status/${idAt(Date.now())}`);

    expect([status, body.data.id]).toEqual([200, 'row-0']);
    expect(db.create).not.toHaveBeenCalled();
  });

  it.each([
    ['a post by another account', `https://x.com/grace/status/${idAt(Date.now())}`],
    ['a post link without a handle', `https://x.com/i/web/status/${idAt(Date.now())}`],
    ['a page that is not a post', 'https://x.com/home'],
    ['an address that only looks like a post', `https://x.com/Ada_L/lists/status/${idAt(Date.now())}`],
    ['an ID with something else in it', `https://x.com/Ada_L/status/${idAt(Date.now())}x`],
  ])('rejects %s', async (_name, url) => {
    const { status } = await track(url);

    expect(status).toBe(400);
    expect(db.create).not.toHaveBeenCalled();
  });

  it('does not store a time in the future, which the metrics cron would never let go of', async () => {
    await track('https://x.com/Ada_L/status/9999999999999999999999999');

    const { postedAt } = db.create.mock.calls[0]![0].data;
    expect(postedAt.getTime()).toBeLessThanOrEqual(Date.now());
  });
});
