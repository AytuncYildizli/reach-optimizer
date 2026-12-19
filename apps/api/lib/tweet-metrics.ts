interface Counts {
  like_count: number;
  retweet_count: number;
  reply_count: number;
  quote_count: number;
  bookmark_count: number;
  impression_count: number;
}

interface Post {
  id: string;
  likeCount: number;
  retweetCount: number;
  replyCount: number;
  quoteCount: number;
  bookmarkCount: number;
  viewCount: number;
}

/** Read only the requested tracked post. Never save a missing post as a zero sample. */
export async function fetchTweetMetrics(
  id: string,
  keys: { BLIPBIRD_METRICS_KEY: string; TWITTER_API_IO_KEY: string },
): Promise<Counts | null> {
  const key = keys.BLIPBIRD_METRICS_KEY.trim();
  if (!key && !keys.TWITTER_API_IO_KEY) return null;
  if (key && !/^\d+$/.test(id)) return null;

  const url = key
    ? `https://api.blipbird.com/twitter/tweets?tweet_ids=${id}`
    : `https://api.twitterapi.io/twitter/tweet?tweet_id=${encodeURIComponent(id)}`;
  const response = await fetch(url, {
    headers: { 'X-API-Key': key || keys.TWITTER_API_IO_KEY, Accept: 'application/json' },
    redirect: 'error',
  });
  if (!response.ok) throw new Error(`Post metrics HTTP ${response.status}`);
  const body = await response.json();
  if (!key) return body?.data?.public_metrics ?? null;
  if (body?.status === 'error' || !Array.isArray(body?.tweets)) return null;

  const post: Post | undefined = body.tweets.find((item: Post) => item?.id === id);
  if (!post) return null;
  const counts = {
    like_count: post.likeCount,
    retweet_count: post.retweetCount,
    reply_count: post.replyCount,
    quote_count: post.quoteCount,
    bookmark_count: post.bookmarkCount,
    impression_count: post.viewCount,
  };
  return Object.values(counts).every(n => Number.isSafeInteger(n) && n >= 0) ? counts : null;
}
