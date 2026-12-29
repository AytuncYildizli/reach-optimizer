/**
 * Learned weights: per-signal point adjustments derived on this device from
 * the posts the user imported. X-Ray scores other people's tweets, so it
 * keeps a plain engine.
 */
import { ScoreEngine, SCORING_CONTRACT } from "@reach/rules-engine";
import { watchLearned } from "../learning/learned";

/** Engine for the user's own drafts (composer score + auto-optimize). */
export const composerEngine = new ScoreEngine();

export function initLearnedWeights(): void {
  watchLearned((learned) => {
    composerEngine.setAdjustments(learned?.scoringContract === SCORING_CONTRACT ? learned.adjustments : null);
  });
}
