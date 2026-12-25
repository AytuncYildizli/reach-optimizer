import { env } from './env';
import type { TrendingTopic, TrendingAlignment } from '@reach/shared-types';

const CACHE_TTL_MS = 15 * 60 * 1000;
/** A region whose lookup failed is left alone this long, so an outage costs one call a minute, not one per request. */
const RETRY_AFTER_FAILURE_MS = 60 * 1000;
/** The trend bonus is an extra on /api/analyze, so a slow upstream must not hold that response. */
const UPSTREAM_TIMEOUT_MS = 3_000;
const TRENDING_BONUS_POINTS = 5;

interface TrendingCache {
  trends: TrendingTopic[];
  /** When `trends` was fetched. During an outage this is the time of the last good lookup. */
  fetchedAt: Date;
  woeid: number;
  /** When the upstream is asked again. Until then every caller gets this answer. */
  expiresAt: Date;
  /** True when the last lookup failed: `trends` is the list from before, or empty. */
  stale: boolean;
}

/** Regions remembered at once. Callers choose the woeid, so each map must be bounded. */
const MAX_CACHED_REGIONS = 20;

/** The last list the upstream returned for each region: trends for one woeid are never served for another. */
const trendingCache = new Map<number, TrendingCache>();
/** Regions whose last lookup failed, and when each may be asked again. Kept apart from the lists, so a failure never takes a list's place. */
const retryAt = new Map<number, number>();
/** Lookups under way. Requests that arrive during one share its answer. */
const lookups = new Map<number, Promise<TrendingCache>>();

async function fetchTrendsFromTwitterApi(woeid = 1): Promise<TrendingTopic[]> {
  const apiKey = env.TWITTER_API_IO_KEY;
  if (!apiKey) return [];
  const url = new URL('https://api.twitterapi.io/twitter/trends');
  url.searchParams.set('woeid', String(woeid));
  const response = await fetch(url.toString(), {
    method: 'GET',
    headers: { 'X-API-Key': apiKey },
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`twitterapi.io trends ${response.status}`);
  const data = await response.json();
  const rawTrends: Array<{ name: string; query?: string; rank?: number; tweet_volume?: number | null }> | undefined = data?.trends ?? data?.data?.trends;
  // A body without a list is an error message, not a region with no trends.
  if (!Array.isArray(rawTrends)) throw new Error('twitterapi.io trends: no list in the answer');
  return rawTrends.map((t, i) => ({ name: t.name, keyword: t.name.replace(/^#/, '').toLowerCase(), rank: t.rank ?? i + 1, tweetVolume: t.tweet_volume ?? null }));
}

export async function getCachedTrends(woeid = 1): Promise<TrendingCache> {
  const cached = trendingCache.get(woeid);
  if (cached && Date.now() < cached.expiresAt.getTime()) return cached;
  const retry = retryAt.get(woeid);
  if (retry !== undefined && Date.now() < retry) return lastKnownTrends(woeid, retry);

  let lookup = lookups.get(woeid);
  if (!lookup) {
    lookup = refreshTrends(woeid).finally(() => lookups.delete(woeid));
    lookups.set(woeid, lookup);
  }
  return lookup;
}

/** Asks the upstream for a region and records how it went. Never rejects. */
async function refreshTrends(woeid: number): Promise<TrendingCache> {
  try {
    const trends = await fetchTrendsFromTwitterApi(woeid);
    const entry = { trends, fetchedAt: new Date(), woeid, expiresAt: new Date(Date.now() + CACHE_TTL_MS), stale: false };
    remember(trendingCache, woeid, entry);
    return entry;
  } catch (error) {
    console.error('[Trending] Fetch failed:', error);
    // The failure is remembered too. Otherwise every request during an outage waits on the upstream again.
    const retry = Date.now() + RETRY_AFTER_FAILURE_MS;
    remember(retryAt, woeid, retry);
    return lastKnownTrends(woeid, retry);
  }
}

/** What a region gets while its lookups fail: the list from before, or none. */
function lastKnownTrends(woeid: number, retry: number): TrendingCache {
  const last = trendingCache.get(woeid);
  return { trends: last?.trends ?? [], fetchedAt: last?.fetchedAt ?? new Date(), woeid, expiresAt: new Date(retry), stale: true };
}

/** Puts a region in the newest slot of a map. When the map is full, its oldest region makes room. */
function remember<V>(regions: Map<number, V>, woeid: number, value: V): void {
  regions.delete(woeid);
  const oldest = regions.keys().next().value;
  if (regions.size >= MAX_CACHED_REGIONS && oldest !== undefined) regions.delete(oldest);
  regions.set(woeid, value);
}

/**
 * Letters, their marks, digits and underscore continue a word or a hashtag.
 * Anything else ends it, including the marks that only style an emoji.
 */
const WORD_CHAR = /(?!\uFE0F)[\p{L}\p{Mn}\p{Mc}\p{N}_]/u;

/**
 * True when any occurrence of the keyword stands as its own word, with or
 * without a leading `#`. "#artist" and "cartoons" do not contain the word "art".
 */
function hasWordMatch(text: string, keyword: string): boolean {
  for (let idx = text.indexOf(keyword); idx !== -1; idx = text.indexOf(keyword, idx + 1)) {
    const before = idx > 0 ? text[idx - 1] : ' ';
    const after = idx + keyword.length < text.length ? text[idx + keyword.length] : ' ';
    if (!WORD_CHAR.test(before) && !WORD_CHAR.test(after)) return true;
  }
  return false;
}

export function checkTrendingAlignment(text: string, trends: TrendingTopic[]): TrendingAlignment {
  if (!text || trends.length === 0) return { isAligned: false, matchedTrends: [], bonusPoints: 0 };
  const lowerText = text.toLowerCase();
  const matchedTrends: TrendingTopic[] = [];
  for (const trend of trends) {
    if (trend.keyword.length <= 2) continue;
    if (hasWordMatch(lowerText, trend.keyword)) matchedTrends.push(trend);
  }
  return { isAligned: matchedTrends.length > 0, matchedTrends, bonusPoints: matchedTrends.length > 0 ? TRENDING_BONUS_POINTS : 0 };
}
