import type { ReachModelSnapshot } from '@reach/shared-types';
import type { WeightAdjustments } from '@reach/rules-engine';

export const POSTS_KEY = 'localPosts';
export const LEARNED_KEY = 'localLearning';

/** What the extension learned from the user's posts. Kept apart from the posts so X tabs read little. */
export interface Learned {
  scoringContract: number;
  adjustments: WeightAdjustments;
  reachModel: ReachModelSnapshot | null;
}

/** Calls back now and after every change. Returns a way to stop. */
export function watchLearned(onChange: (learned: Learned | null) => void): () => void {
  let stopped = false;
  const tell = (value: unknown) => { if (!stopped) onChange((value as Learned | undefined) ?? null); };
  const listener = (changes: { [key: string]: chrome.storage.StorageChange }, area: string) => {
    if (area === 'local' && changes[LEARNED_KEY]) tell(changes[LEARNED_KEY].newValue);
  };
  try {
    chrome.storage.onChanged.addListener(listener);
    chrome.storage.local.get(LEARNED_KEY, (result) => tell(result?.[LEARNED_KEY]));
  } catch { /* extension context lost */ }
  return () => {
    stopped = true;
    try { chrome.storage.onChanged.removeListener(listener); } catch { /* extension context lost */ }
  };
}
