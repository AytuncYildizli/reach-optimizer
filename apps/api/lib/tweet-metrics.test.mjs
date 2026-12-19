import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fetchTweetMetrics } from './tweet-metrics.ts';

const keys = { BLIPBIRD_METRICS_KEY: 'metrics-only', TWITTER_API_IO_KEY: 'old' };
const post = {
  id: '1234567890123456789', likeCount: 1, retweetCount: 2, replyCount: 3,
  quoteCount: 4, bookmarkCount: 5, viewCount: 0,
};

test('selects the tracked ID as a string and maps every count used by scoring', async t => {
  const upstream = t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ tweets: [{ ...post, id: 'other', viewCount: 99 }, post] }));
  assert.deepEqual(await fetchTweetMetrics(post.id, keys), {
    like_count: 1, retweet_count: 2, reply_count: 3,
    quote_count: 4, bookmark_count: 5, impression_count: 0,
  });
  const [url, options] = upstream.mock.calls[0].arguments;
  assert.equal(url, `https://api.blipbird.com/twitter/tweets?tweet_ids=${post.id}`);
  assert.equal(options.headers['X-API-Key'], 'metrics-only');
  assert.equal(options.redirect, 'error');
});

test('missing, unrelated or incomplete posts do not produce a snapshot', async t => {
  const bodies = [{ tweets: [] }, { tweets: [{ ...post, id: '2' }] }, { tweets: [{ id: post.id }] }];
  t.mock.method(globalThis, 'fetch', async () => Response.json(bodies.shift()));
  for (let i = 0; i < 3; i++) assert.equal(await fetchTweetMetrics(post.id, keys), null);
});

test('the legacy key stays on its own host and 410 does not trigger a fallback', async t => {
  const upstream = t.mock.method(globalThis, 'fetch', async () => new Response('', { status: 410 }));
  await assert.rejects(fetchTweetMetrics(post.id, { ...keys, BLIPBIRD_METRICS_KEY: '' }), /410/);
  assert.equal(upstream.mock.callCount(), 1);
  const [url, options] = upstream.mock.calls[0].arguments;
  assert.equal(new URL(url).host, 'api.twitterapi.io');
  assert.equal(options.headers['X-API-Key'], 'old');
});

test('skip unconfigured reads and reject a list in a single tracked ID', async t => {
  const upstream = t.mock.method(globalThis, 'fetch', async () => Response.json({}));
  assert.equal(await fetchTweetMetrics('1,2', keys), null);
  assert.equal(await fetchTweetMetrics('1', { BLIPBIRD_METRICS_KEY: '', TWITTER_API_IO_KEY: '' }), null);
  assert.equal(upstream.mock.callCount(), 0);
});
