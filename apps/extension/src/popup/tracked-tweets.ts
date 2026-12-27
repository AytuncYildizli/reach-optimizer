/** One sample of a tracked tweet's public counts. */
export interface TweetMetrics {
  views?: number;
  likes?: number;
  replies?: number;
  retweets?: number;
}

/** A row of GET /api/tweets/metrics. */
export interface TrackedTweet {
  id: string;
  content: string;
  reachScore: number;
  tweetUrl?: string;
  /** Newest first. The API sends the latest sample only, and none before the first fetch. */
  metrics?: TweetMetrics[];
  createdAt: string;
}

export function formatNumber(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (n >= 1_000) return (n / 1_000).toFixed(1) + 'K';
  return String(n);
}

/** Labels such as "1.2K views" for the latest sample. Empty while the tweet has no metrics. */
export function metricLabels(tweet: TrackedTweet): string[] {
  const latest = tweet.metrics?.[0];
  if (!latest) return [];

  const labels: string[] = [];
  if (latest.views !== undefined) labels.push(`${formatNumber(latest.views)} views`);
  if (latest.likes !== undefined) labels.push(`${formatNumber(latest.likes)} likes`);
  if (latest.replies !== undefined) labels.push(`${formatNumber(latest.replies)} replies`);
  return labels;
}
