import { MAX_LEARNED_ADJUSTMENT } from '@reach/rules-engine';

export interface RulePerformance {
  ruleId: string;
  timesTriggered: number;
  timesNotTriggered: number;
  avgOutcomeWhenTriggered: number;
  avgOutcomeWhenNotTriggered: number;
  /** How much better posts did when this rule fired, in outcome points. */
  lift: number;
}

/**
 * Posts needed on each side before a lift is believed. A lift compares posts
 * where the rule fired with posts where it did not, so it needs both groups.
 */
export const MIN_SAMPLES_PER_SIDE = 3;

/** A lift smaller than this, in outcome points, does not move a weight. */
const MIN_LIFT = 10;

/** Outcome scores for one rule, split by whether it fired, as averages and a lift. */
export function summarizeRule(
  ruleId: string,
  triggered: number[],
  notTriggered: number[],
): RulePerformance {
  const avgTriggered = mean(triggered);
  const avgNotTriggered = mean(notTriggered);
  return {
    ruleId,
    timesTriggered: triggered.length,
    timesNotTriggered: notTriggered.length,
    avgOutcomeWhenTriggered: Math.round(avgTriggered),
    avgOutcomeWhenNotTriggered: Math.round(avgNotTriggered),
    lift: Math.round(avgTriggered - avgNotTriggered),
  };
}

/**
 * Weight adjustments from rule performance. A rule with too few posts on
 * either side is skipped: a signal that fires on every post has nothing to be
 * compared against, and its lift would just be its average outcome.
 */
export function generateWeightAdjustments(
  performance: RulePerformance[],
): Record<string, number> {
  const adjustments: Record<string, number> = {};

  for (const rule of performance) {
    if (rule.timesTriggered < MIN_SAMPLES_PER_SIDE) continue;
    if (rule.timesNotTriggered < MIN_SAMPLES_PER_SIDE) continue;
    if (Math.abs(rule.lift) <= MIN_LIFT) continue;

    // The engine applies these (ScoreEngine.setAdjustments).
    adjustments[rule.ruleId] = Math.max(
      -MAX_LEARNED_ADJUSTMENT,
      Math.min(MAX_LEARNED_ADJUSTMENT, Math.round(rule.lift / 5)),
    );
  }

  return adjustments;
}

function mean(values: number[]): number {
  return values.length > 0 ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
}
