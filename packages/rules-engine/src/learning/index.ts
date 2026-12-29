import { SIGNAL_NAMES } from '@reach/shared-types';
import { ScoreEngine, type WeightAdjustments } from '../engine';
import type { HistoryPost } from '../forecast/dataset';
import { calculateOutcomeScore } from './outcome-scorer';
import { generateWeightAdjustments, summarizeRule } from './rule-performance';

export { calculateOutcomeScore, compareScores } from './outcome-scorer';
export { generateWeightAdjustments, summarizeRule, MIN_SAMPLES_PER_SIDE } from './rule-performance';
export type { RulePerformance } from './rule-performance';

/** Posts with views needed before any weight moves. */
export const MIN_POSTS_TO_LEARN = 5;

/**
 * Weight adjustments from how an account's posts did. A signal "fired" on a
 * post when it was applicable and moved the score. Posts are scored with the
 * default weights, so earlier adjustments do not feed into new ones.
 */
export function learnWeights(posts: HistoryPost[]): WeightAdjustments {
  const measured = posts.filter((post) => post.impressions > 0 && post.kind !== 'reply' && post.text.trim());
  if (measured.length < MIN_POSTS_TO_LEARN) return {};

  const engine = new ScoreEngine();
  const stats = new Map(SIGNAL_NAMES.map((name) => [name, { fired: [] as number[], quiet: [] as number[] }]));
  for (const post of measured) {
    const outcome = calculateOutcomeScore({ ...post, views: post.impressions });
    const { signalScores } = engine.evaluate({
      text: post.text,
      platform: 'x',
      isThread: false,
      hasMedia: post.mediaType != null,
      mediaType: post.mediaType ?? undefined,
      isQuoteTweet: post.kind === 'quote',
    });
    for (const [name, { fired, quiet }] of stats) {
      const signal = signalScores[name];
      (signal && signal.applicable !== false && signal.score !== 0 ? fired : quiet).push(outcome);
    }
  }
  return generateWeightAdjustments(
    [...stats].map(([name, { fired, quiet }]) => summarizeRule(`signal:${name}`, fired, quiet)),
  );
}
