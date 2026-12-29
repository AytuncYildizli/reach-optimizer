export { ScoreEngine, MAX_LEARNED_ADJUSTMENT } from './engine';
export type { WeightAdjustments } from './engine';
export {
  parsePostsJson,
  runBacktest,
  runPooledBacktest,
  runSnapshotBacktest,
  forecastDraft,
  judgeTarget,
  judgeLogMae,
  importHistory,
  historyToJson,
  trainAccountModel,
  score,
  parseAccountModel,
} from './forecast';
export type {
  HistoryPost,
  BacktestOptions,
  BacktestReport,
  DraftInput,
  PooledBacktestReport,
  SnapshotBacktestReport,
  ImportResult,
  TrainAccountResult,
} from './forecast';
export { buildContext } from './context';
export { learnWeights, MIN_POSTS_TO_LEARN } from './learning';
export { buildTimingData } from './timing';
export { SCORING_CONTRACT } from './forecast/features';
export { runAllSignals, signalPredictors } from './signals';
export type { SignalPredictor } from './signals';
export { default as weights } from './config/weights.json';

// Individual signal predictors (escape hatch for tests / extension fine-tuning)
export {
  predictFavorite,
  predictReply,
  predictRetweet,
  predictQuote,
  predictShare,
  predictShareViaDm,
  predictShareViaCopyLink,
  predictClick,
  predictProfileClick,
  predictFollowAuthor,
  predictPhotoExpand,
  predictVqv,
  predictDwell,
  predictContDwellTime,
  predictContClickDwellTime,
  predictQuotedClick,
  predictQuotedVqv,
  predictNotDwelled,
  predictNotInterested,
  predictBlockAuthor,
  predictMuteAuthor,
  predictReport,
} from './signals';
