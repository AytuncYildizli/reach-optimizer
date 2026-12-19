import { env } from './env';
import type { TrendingTopic, TrendingAlignment } from '@reach/shared-types';

const CACHE_TTL_MS = 15 * 60 * 1000;
const TRENDING_BONUS_POINTS = 5;

interface TrendingCache {
  trends: TrendingTopic[];
  fetchedAt: Date;
  woeid: number;
}

// Bound the cache because the public endpoint accepts a caller-supplied WOEID.
const trendsByLocation = new Map<string, TrendingCache>();
const MAX_LOCATIONS = 32;

async function fetchTrends(woeid: number, useSorsa: boolean): Promise<TrendingTopic[]> {
  const url = new URL(useSorsa
    ? 'https://api.sorsa.io/v3/trends'
    : 'https://api.twitterapi.io/twitter/trends');
  url.searchParams.set('woeid', String(woeid));
  const headers = new Headers();
  if (useSorsa) headers.set('ApiKey', env.SORSA_API_KEY);
  else headers.set('X-API-Key', env.TWITTER_API_IO_KEY);
  const response = await fetch(url, { headers, redirect: 'error' });
  if (!response.ok) throw new Error(`${url.hostname} trends ${response.status}`);
  const data = await response.json();
  const rawTrends: Array<{ name: string; query?: string; rank?: number; tweet_volume?: number | null }> = data.trends ?? data.data?.trends ?? [];
  return rawTrends.map((t, i) => ({ name: t.name, keyword: t.name.replace(/^#/, '').toLowerCase(), rank: t.rank ?? i + 1, tweetVolume: t.tweet_volume ?? null }));
}

export async function getCachedTrends(woeid = 1): Promise<TrendingCache> {
  const useSorsa = Boolean(env.SORSA_API_KEY);
  if (!useSorsa && !env.TWITTER_API_IO_KEY) return { trends: [], fetchedAt: new Date(), woeid };
  const key = `${useSorsa ? 'sorsa' : 'legacy'}:${woeid}`;
  const cached = trendsByLocation.get(key);
  if (cached && Date.now() - cached.fetchedAt.getTime() < CACHE_TTL_MS) return cached;
  try {
    const trends = await fetchTrends(woeid, useSorsa);
    const entry = { trends, fetchedAt: new Date(), woeid };
    trendsByLocation.delete(key);
    if (trendsByLocation.size >= MAX_LOCATIONS) {
      const oldest = trendsByLocation.keys().next();
      if (!oldest.done) trendsByLocation.delete(oldest.value);
    }
    trendsByLocation.set(key, entry);
    return entry;
  } catch (error) {
    console.error('[Trending] Fetch failed:', error);
    if (cached) return cached;
    return { trends: [], fetchedAt: new Date(), woeid };
  }
}

function hasWordMatch(text: string, keyword: string): boolean {
  const idx = text.indexOf(keyword);
  if (idx === -1) return false;
  const before = idx > 0 ? text[idx - 1] : ' ';
  const after = idx + keyword.length < text.length ? text[idx + keyword.length] : ' ';
  return /[\s,.!?;:'"()\-\/\n\r#@]/.test(before) && /[\s,.!?;:'"()\-\/\n\r#@]/.test(after);
}

export function checkTrendingAlignment(text: string, trends: TrendingTopic[]): TrendingAlignment {
  if (!text || trends.length === 0) return { isAligned: false, matchedTrends: [], bonusPoints: 0 };
  const lowerText = text.toLowerCase();
  const matchedTrends: TrendingTopic[] = [];
  for (const trend of trends) {
    if (trend.keyword.length <= 2) continue;
    if (lowerText.includes(`#${trend.keyword}`) || hasWordMatch(lowerText, trend.keyword)) {
      matchedTrends.push(trend);
    }
  }
  return { isAligned: matchedTrends.length > 0, matchedTrends, bonusPoints: matchedTrends.length > 0 ? TRENDING_BONUS_POINTS : 0 };
}
