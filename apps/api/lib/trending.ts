import { env } from './env';
import type { TrendingTopic, TrendingAlignment } from '@reach/shared-types';

const CACHE_TTL_MS = 15 * 60 * 1000;
const TRENDING_BONUS_POINTS = 5;

interface TrendingCache {
  trends: TrendingTopic[];
  fetchedAt: Date;
  woeid: number;
}

/** Regions cached at once. Callers choose the woeid, so the cache must be bounded. */
const MAX_CACHED_REGIONS = 20;

/** One entry per region: trends for one woeid are never served for another. */
const trendingCache = new Map<number, TrendingCache>();

async function fetchTrendsFromTwitterApi(woeid = 1): Promise<TrendingTopic[]> {
  const apiKey = env.TWITTER_API_IO_KEY;
  if (!apiKey) return [];
  const url = new URL('https://api.twitterapi.io/twitter/trends');
  url.searchParams.set('woeid', String(woeid));
  const response = await fetch(url.toString(), { method: 'GET', headers: { 'X-API-Key': apiKey } });
  if (!response.ok) throw new Error(`twitterapi.io trends ${response.status}`);
  const data = await response.json();
  const rawTrends: Array<{ name: string; query?: string; rank?: number; tweet_volume?: number | null }> = data.trends ?? data.data?.trends ?? [];
  return rawTrends.map((t, i) => ({ name: t.name, keyword: t.name.replace(/^#/, '').toLowerCase(), rank: t.rank ?? i + 1, tweetVolume: t.tweet_volume ?? null }));
}

export async function getCachedTrends(woeid = 1): Promise<TrendingCache> {
  const cached = trendingCache.get(woeid);
  if (cached && Date.now() - cached.fetchedAt.getTime() < CACHE_TTL_MS) return cached;
  try {
    const trends = await fetchTrendsFromTwitterApi(woeid);
    const fresh: TrendingCache = { trends, fetchedAt: new Date(), woeid };
    // Re-inserting moves the region to the newest slot; the oldest one makes room.
    trendingCache.delete(woeid);
    const oldest = trendingCache.keys().next().value;
    if (trendingCache.size >= MAX_CACHED_REGIONS && oldest !== undefined) trendingCache.delete(oldest);
    trendingCache.set(woeid, fresh);
    return fresh;
  } catch (error) {
    console.error('[Trending] Fetch failed:', error);
    return cached ?? { trends: [], fetchedAt: new Date(), woeid };
  }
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
