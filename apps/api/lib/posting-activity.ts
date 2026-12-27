import type { AccountHealthFactor } from '@reach/shared-types';

/** Points the Posting Activity factor can contribute to account health. */
export const POSTING_ACTIVITY_MAX = 15;

/**
 * Posting Activity factor from an account's lifetime posts per day.
 * Research: 2-5 posts a day is optimal, with diminishing returns after 5.
 */
export function scorePostingActivity(
  tweetsPerDay: number,
): Pick<AccountHealthFactor, 'score' | 'status' | 'tip'> {
  if (tweetsPerDay > 5) {
    return {
      score: 8,
      status: 'warning',
      tip: 'High posting frequency — diminishing returns after 5 tweets/day',
    };
  }
  if (tweetsPerDay >= 2) return { score: POSTING_ACTIVITY_MAX, status: 'great' };
  if (tweetsPerDay >= 1) {
    return { score: 10, status: 'good', tip: 'Posting 2-5x per day is optimal for the algorithm' };
  }
  if (tweetsPerDay >= 0.3) {
    return {
      score: 5,
      status: 'warning',
      tip: 'Post more frequently — the algorithm rewards consistent daily activity',
    };
  }
  return {
    score: 0,
    status: 'critical',
    tip: 'Very low activity — the algorithm needs regular posting to build your distribution',
  };
}
