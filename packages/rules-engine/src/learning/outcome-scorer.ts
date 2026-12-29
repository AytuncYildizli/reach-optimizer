/**
 * Scales the log curve so a weighted engagement rate of 0.1% scores about 14,
 * 1% about 49, 5% about 81, and 10% about 95. It rounds to 100 from about 12.3%.
 */
const OUTCOME_SCALE = 47.5;

/**
 * Calculates a normalized outcome score (0-100) from real tweet metrics.
 * Based on X algorithm signal weights from research.
 */
export function calculateOutcomeScore(metrics: {
  likes: number;
  retweets: number;
  replies: number;
  quotes: number;
  bookmarks: number;
  views: number;
}): number {
  // Weighted engagement (from algorithm research)
  const weighted =
    metrics.replies * 8 +
    metrics.quotes * 6 +
    metrics.bookmarks * 5 +
    metrics.retweets * 3 +
    metrics.likes * 1;

  // Normalize by views (engagement rate)
  const views = Math.max(metrics.views, 1);
  const engagementRate = weighted / views;

  const score = OUTCOME_SCALE * Math.log10(engagementRate * 1000 + 1);
  return Math.round(Math.min(100, Math.max(0, score)));
}

/**
 * Compares predicted reach score vs actual outcome score.
 * Returns correlation data for weight learning.
 */
export function compareScores(
  predicted: number,
  outcome: number,
): {
  delta: number;
  accuracy: 'accurate' | 'overestimated' | 'underestimated';
  confidence: number; // 0-1, how much to trust this data point
} {
  const delta = outcome - predicted;
  const accuracy =
    Math.abs(delta) <= 15 ? 'accurate' : delta > 0 ? 'underestimated' : 'overestimated';

  // Higher confidence when we have more data (outcome > 0 means real engagement)
  const confidence = outcome > 0 ? Math.min(1, outcome / 100) : 0;

  return { delta, accuracy, confidence };
}
