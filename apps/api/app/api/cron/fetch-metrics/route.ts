import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@lib/db';
import { env } from '@lib/env';
import { verifyCronAuth } from '@lib/cron-auth';
import { calculateOutcomeScore } from '@lib/outcome-scorer';

export const runtime = 'nodejs';
export const maxDuration = 60;

/** One lookup may take this long. */
const LOOKUP_TIMEOUT_MS = 5_000;
/** When this many lookups fail before any has worked, the provider is taken to be down. */
const FAILURES_THAT_MEAN_DOWN = 3;
/** Lookups stop this long into the run, so it can still answer inside `maxDuration`. */
const RUN_BUDGET_MS = 45_000;

/** `tweet_metrics` columns, and the provider field each one is read from. */
const COUNT_FIELDS = {
  likes: 'like_count',
  retweets: 'retweet_count',
  replies: 'reply_count',
  quotes: 'quote_count',
  bookmarks: 'bookmark_count',
  views: 'impression_count',
} as const;

type Counts = Record<keyof typeof COUNT_FIELDS, number>;

export async function GET(request: NextRequest) {
  // The time the database query takes counts against the run too.
  const deadline = Date.now() + RUN_BUDGET_MS;
  const denied = verifyCronAuth(request);
  if (denied) return denied;
  if (!env.TWITTER_API_IO_KEY) {
    return NextResponse.json(
      { success: false, error: 'Twitter API not configured', code: 'INTERNAL_ERROR' },
      { status: 503 },
    );
  }

  // Tweets from the last 24 hours, plus older ones that were just registered:
  // the extension registers a tweet when it sees it, which can be days later.
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const tweets = await prisma.trackedTweet.findMany({
    where: {
      xTweetId: { not: null },
      OR: [{ postedAt: { gte: since } }, { createdAt: { gte: since }, metrics: { none: {} } }],
    },
    select: {
      id: true,
      xTweetId: true,
      reachScore: true,
    },
  });

  // Each run starts at a different post. In a fixed order, the posts behind a
  // few that always fail, or past the time limit, would be left out every time.
  const start = Math.floor(Math.random() * tweets.length);
  const queue = [...tweets.slice(start), ...tweets.slice(0, start)];

  const summary = { updated: 0, missing: 0, failed: 0, skipped: 0 };
  let providerAnswered = false;

  for (const [index, tweet] of queue.entries()) {
    if (!tweet.xTweetId) continue;
    const providerDown = !providerAnswered && summary.failed >= FAILURES_THAT_MEAN_DOWN;
    if (providerDown || Date.now() >= deadline) {
      summary.skipped = queue.length - index;
      break;
    }

    try {
      const counts = await fetchCounts(tweet.xTweetId);
      providerAnswered = true;
      if (!counts) {
        summary.missing++;
        console.error(`[Cron] No metrics in response for tweet ${tweet.xTweetId}`);
        continue;
      }

      // Velocity score: engagement rate per view
      const totalEngagement =
        counts.likes + counts.retweets + counts.replies + counts.quotes + counts.bookmarks;
      const velocityScore = counts.views > 0 ? (totalEngagement / counts.views) * 100 : null;

      await prisma.tweetMetric.create({
        data: { trackedTweetId: tweet.id, ...counts, velocityScore },
      });

      // Log the outcome score for the feedback loop
      console.log(
        `[Metrics] Tweet ${tweet.xTweetId}: outcome=${calculateOutcomeScore(counts)}, predicted=${tweet.reachScore}`,
      );

      summary.updated++;
    } catch (error) {
      summary.failed++;
      console.error(`[Cron] Failed to fetch metrics for tweet ${tweet.xTweetId}:`, error);
    }
  }

  // Failures with nothing stored mean the run failed, not that there was nothing to do.
  if (summary.failed > 0 && summary.updated === 0) {
    return NextResponse.json(
      { success: false, error: 'No post metrics could be refreshed', code: 'INTERNAL_ERROR', ...summary },
      { status: 502 },
    );
  }
  return NextResponse.json({ success: true, ...summary });
}

/** A post's counts, or null when the provider has none for it. Throws when the provider fails. */
async function fetchCounts(xTweetId: string): Promise<Counts | null> {
  const url = new URL('https://api.twitterapi.io/twitter/tweet');
  url.searchParams.set('tweet_id', xTweetId);
  const res = await fetch(url, {
    headers: { 'X-API-Key': env.TWITTER_API_IO_KEY, Accept: 'application/json' },
    signal: AbortSignal.timeout(LOOKUP_TIMEOUT_MS),
  });
  // An unknown post is not an outage: the provider answered.
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Metrics provider answered ${res.status}`);

  const json = await res.json();
  // A body without `data` says nothing about the post: it is an error message sent with status 200.
  if (!json?.data || typeof json.data !== 'object') throw new Error('Metrics provider answered without data');
  return readCounts(json.data.public_metrics);
}

/**
 * All six counts, or null when one is missing. A count the provider did not
 * report is never stored as 0: readers take a post's newest row, so a row of
 * made-up zeros would hide the real counts stored before it.
 */
function readCounts(metrics: unknown): Counts | null {
  if (!metrics || typeof metrics !== 'object') return null;
  const reported = metrics as Record<string, unknown>;
  const counts = {} as Counts;
  for (const [column, field] of Object.entries(COUNT_FIELDS) as [keyof Counts, string][]) {
    const value = reported[field];
    if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) return null;
    counts[column] = value;
  }
  return counts;
}
