/**
 * The auto-optimize search: ask for rewrites of the best draft so far, score
 * them, and keep the winner. Scoring and generation are passed in, so the
 * search itself has no network or engine dependency.
 */

export interface ScoredText {
  text: string;
  score: number;
}

export interface OptimizeRound {
  round: number;
  bestText: string;
  bestScore: number;
  /** `bestScore` minus the original draft's score. */
  delta: number;
  /** This round's rewrites, highest score first. */
  alternatives: ScoredText[];
}

export interface OptimizeResult {
  originalScore: number;
  finalScore: number;
  improvement: number;
  rounds: OptimizeRound[];
  totalGenerated: number;
  bestText: string;
}

export interface OptimizeOptions {
  originalText: string;
  maxRounds: number;
  score: (text: string) => number;
  /** Rewrites of `seedText`. An empty list means the round produced nothing. */
  generate: (seedText: string, round: number) => Promise<string[]>;
}

/** Rounds one request may run; each round is one model call. */
export const MAX_OPTIMIZE_ROUNDS = 5;
/** A draft at or above this score is not worth another round. */
export const TARGET_SCORE = 85;

/** The caller's round limit, kept to 1..MAX_OPTIMIZE_ROUNDS. Defaults to the maximum. */
export function roundLimit(requested: unknown): number {
  if (typeof requested !== 'number' || !Number.isFinite(requested)) return MAX_OPTIMIZE_ROUNDS;
  return Math.min(MAX_OPTIMIZE_ROUNDS, Math.max(1, Math.floor(requested)));
}

export async function optimizeDraft(options: OptimizeOptions): Promise<OptimizeResult> {
  const { originalText, maxRounds, score, generate } = options;
  const originalScore = score(originalText);

  let bestText = originalText;
  let bestScore = originalScore;
  let totalGenerated = 0;
  const rounds: OptimizeRound[] = [];

  for (let round = 1; round <= maxRounds; round++) {
    const variations = await generate(bestText, round);
    totalGenerated += variations.length;

    const alternatives = variations
      .map((text) => ({ text, score: score(text) }))
      .sort((a, b) => b.score - a.score);

    const scoreBeforeRound = bestScore;
    const top = alternatives[0];
    if (top && top.score > bestScore) {
      bestText = top.text;
      bestScore = top.score;
    }

    rounds.push({ round, bestText, bestScore, delta: bestScore - originalScore, alternatives });

    if (bestScore >= TARGET_SCORE) break;
    // Round 1 gets a second try; after that a round with no gain is a plateau.
    if (round > 1 && bestScore === scoreBeforeRound) break;
  }

  return {
    originalScore,
    finalScore: bestScore,
    improvement: bestScore - originalScore,
    rounds,
    totalGenerated,
    bestText,
  };
}
