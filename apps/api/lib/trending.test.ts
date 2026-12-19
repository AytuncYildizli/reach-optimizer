import assert from 'node:assert/strict';
import test, { afterEach } from 'node:test';
import { checkTrendingAlignment, getCachedTrends } from './trending';

const saved = { SORSA_API_KEY: process.env.SORSA_API_KEY, TWITTER_API_IO_KEY: process.env.TWITTER_API_IO_KEY };
afterEach(() => {
  for (const [key, value] of Object.entries(saved)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

test('a separate key opts into Sorsa, preserving regional data and the scoring contract', async t => {
  process.env.SORSA_API_KEY = 'new';
  process.env.TWITTER_API_IO_KEY = 'legacy';
  const requests: Request[] = [];
  t.mock.method(globalThis, 'fetch', async (url: URL, options: RequestInit) => {
    requests.push(new Request(url, options));
    return Response.json({ trends: [{ name: '#Space', query: '%23Space' }] });
  });
  const result = await getCachedTrends(23424977);
  assert.equal(await getCachedTrends(23424977), result);
  assert.equal(requests.length, 1);
  assert.equal(requests[0].url, 'https://api.sorsa.io/v3/trends?woeid=23424977');
  assert.equal(requests[0].headers.get('ApiKey'), 'new');
  assert.equal(requests[0].headers.has('X-API-Key'), false);
  assert.equal(requests[0].redirect, 'error');
  assert.deepEqual(result.trends, [{ name: '#Space', keyword: 'space', rank: 1, tweetVolume: null }]);
  assert.equal(checkTrendingAlignment('Explore #Space', result.trends).isAligned, true);
});

test('an error never serves trends from another region or calls another provider', async t => {
  process.env.SORSA_API_KEY = 'new';
  process.env.TWITTER_API_IO_KEY = 'legacy';
  t.mock.method(console, 'error', () => {});
  const fetcher = t.mock.method(globalThis, 'fetch', async (url: URL) =>
    url.searchParams.get('woeid') === '20'
      ? Response.json({ trends: [{ name: 'Example' }] })
      : new Response(null, { status: 429 }));
  assert.equal((await getCachedTrends(20)).trends.length, 1);
  const other = await getCachedTrends(21);
  assert.equal(other.woeid, 21);
  assert.deepEqual(other.trends, []);
  assert.equal(fetcher.mock.callCount(), 2);
});

test('legacy and Sorsa responses for the same WOEID stay separate', async t => {
  process.env.SORSA_API_KEY = ' ';
  process.env.TWITTER_API_IO_KEY = 'legacy';
  const requests: Request[] = [];
  t.mock.method(globalThis, 'fetch', async (url: URL, options: RequestInit) => {
    requests.push(new Request(url, options));
    return Response.json({ data: { trends: [{ name: 'News', rank: 7, tweet_volume: 100 }] } });
  });
  const result = await getCachedTrends(42);
  assert.equal(result.trends[0].rank, 7);
  assert.equal(result.trends[0].tweetVolume, 100);
  assert.equal(requests[0].url, 'https://api.twitterapi.io/twitter/trends?woeid=42');
  assert.equal(requests[0].headers.get('X-API-Key'), 'legacy');
  assert.equal(requests[0].headers.has('ApiKey'), false);
  process.env.SORSA_API_KEY = 'new';
  await getCachedTrends(42);
  assert.equal(requests.length, 2);
  assert.equal(requests[1].headers.get('ApiKey'), 'new');
});

test('no key needs no network', async t => {
  delete process.env.SORSA_API_KEY;
  delete process.env.TWITTER_API_IO_KEY;
  const fetcher = t.mock.method(globalThis, 'fetch', async () => Response.json({}));
  assert.deepEqual((await getCachedTrends(42)).trends, []);
  assert.equal(fetcher.mock.callCount(), 0);
});
