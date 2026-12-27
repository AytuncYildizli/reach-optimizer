import { SIGNAL_NAMES, type SignalName } from '@reach/shared-types';
import { prisma } from './db';
import { calculateOutcomeScore } from './outcome-scorer';
import { summarizeRule, type RulePerformance } from './rule-performance';

/** Adjustment keys match the ruleIds the v4 engine puts on suggestions. */
const signalRuleId = (name: SignalName) => `signal:${name}`;
const ALL_RULE_IDS = SIGNAL_NAMES.map(signalRuleId);

/**
 * Analyzes which rules correlate with high-performing tweets.
 * Uses tracked tweets + metrics to find patterns.
 */
export async function analyzeRulePerformance(userId?: string): Promise<RulePerformance[]> {
  // Get tracked tweets with both reach scores and real metrics
  const where: Record<string, unknown> = {};
  if (userId) where.userId = userId;

  const tweets = await prisma.trackedTweet.findMany({
    where,
    include: { metrics: { orderBy: { measuredAt: 'desc' }, take: 1 } },
  });

  // Filter to tweets that have real metrics (views > 0)
  const tweetsWithMetrics = tweets.filter((t) => {
    const m = t.metrics[0];
    return m && m.views > 0;
  });

  if (tweetsWithMetrics.length < 5) {
    return []; // Need minimum 5 tweets with metrics to learn
  }

  // For each tweet, get the analysis record which contains rule_results
  const analyses = await prisma.analysis.findMany({
    where: userId ? { userId } : {},
    orderBy: { createdAt: 'desc' },
    take: 100,
  });

  // Build rule performance map
  const ruleStats: Record<string, { triggered: number[]; notTriggered: number[] }> = {};

  for (const tweet of tweetsWithMetrics) {
    const outcomeScore = calculateOutcomeScore(tweet.metrics[0]!);

    // Find matching analysis by content similarity
    const analysis = analyses.find(
      (a) =>
        a.contentText &&
        tweet.content &&
        a.contentText.substring(0, 50) === tweet.content.substring(0, 50),
    );

    if (!analysis) continue;

    // Parse rule results from analysis
    // v4 rows store the engine's signalScores object in ruleResults. A
    // signal "fired" when it was applicable and moved the score. Older v3
    // rows (an array) have no v4 signals and are skipped.
    const signalScores = analysis.ruleResults as unknown;
    if (!signalScores || typeof signalScores !== 'object' || Array.isArray(signalScores)) continue;

    const firedRules = new Set<string>();
    for (const name of SIGNAL_NAMES) {
      const sig = (signalScores as Record<string, { score?: number; applicable?: boolean }>)[name];
      if (sig && sig.applicable !== false && typeof sig.score === 'number' && sig.score !== 0) {
        firedRules.add(signalRuleId(name));
      }
    }

    for (const ruleId of ALL_RULE_IDS) {
      if (!ruleStats[ruleId]) ruleStats[ruleId] = { triggered: [], notTriggered: [] };
      if (firedRules.has(ruleId)) {
        ruleStats[ruleId].triggered.push(outcomeScore);
      } else {
        ruleStats[ruleId].notTriggered.push(outcomeScore);
      }
    }
  }

  return Object.entries(ruleStats)
    .map(([ruleId, stats]) => summarizeRule(ruleId, stats.triggered, stats.notTriggered))
    .sort((a, b) => Math.abs(b.lift) - Math.abs(a.lift));
}
