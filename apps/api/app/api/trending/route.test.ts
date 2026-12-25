import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { createToken } from '@lib/auth';
import { GET } from './route';

async function requestTrends(woeid: number): Promise<{ response: Response; data: Record<string, unknown> }> {
  const token = await createToken('user-1');
  const response = await GET(
    new NextRequest(`https://api.test/api/trending?woeid=${woeid}`, {
      headers: { Authorization: `Bearer ${token}` },
    }),
  );
  return { response, data: (await response.json()).data };
}

function maxAge(response: Response): number {
  return Number(response.headers.get('Cache-Control')?.match(/max-age=(\d+)/)?.[1]);
}

describe('GET /api/trending', () => {
  beforeEach(() => {
    process.env.JWT_SECRET = 'test-secret';
    process.env.TWITTER_API_IO_KEY = 'test-key';
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    delete process.env.JWT_SECRET;
    delete process.env.TWITTER_API_IO_KEY;
  });

  it('marks a failed lookup as stale and does not let it be cached for the full window', async () => {
    vi.stubGlobal('fetch', async () => {
      throw new TypeError('fetch failed');
    });

    const { response, data } = await requestTrends(9201);

    expect(response.status).toBe(200);
    expect(data).toMatchObject({ trends: [], woeid: 9201, stale: true });
    expect(data.cacheExpiresIn).toBeLessThanOrEqual(60);
    expect(maxAge(response)).toBeLessThanOrEqual(60);
  });

  it('lets a current list be cached until the server fetches a new one', async () => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ trends: [{ name: '#Now' }] })));

    const { response, data } = await requestTrends(9202);

    expect(data).toMatchObject({ stale: false, woeid: 9202 });
    expect(maxAge(response)).toBeGreaterThan(60);
    expect(maxAge(response)).toBeLessThanOrEqual(15 * 60);
  });
});
