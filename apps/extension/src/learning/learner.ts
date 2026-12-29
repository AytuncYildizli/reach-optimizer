import { learnWeights, runBacktest, SCORING_CONTRACT } from '@reach/rules-engine';
import type { LocalPost } from './analytics-csv';
import { LEARNED_KEY, POSTS_KEY, type Learned } from './learned';

/** Keeps storage and fitting small. */
export const MAX_POSTS = 1000;
const MIN_AGE_DAYS = 3;

/** Newer numbers replace older ones for the same post. An older export, with fewer views, does not. */
export function mergePosts(stored: LocalPost[], incoming: LocalPost[], keepLarger = true): LocalPost[] {
  const byId = new Map(stored.map((post) => [post.id, post]));
  for (const post of incoming) {
    const old = byId.get(post.id);
    if (keepLarger && old && old.impressions > post.impressions) continue;
    byId.set(post.id, post);
  }
  return [...byId.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, MAX_POSTS);
}

export function learn(posts: LocalPost[], now = new Date()): Learned {
  // A post's numbers stop moving after a few days. What counts is its age when they were read.
  const settled = posts.filter((post) => !post.undated && Date.parse(post.measuredAt) - Date.parse(post.createdAt) >= MIN_AGE_DAYS * 864e5);
  const reachModel = settled.length > 0
    ? runBacktest(settled, { timezone: 'UTC', asOf: now, minAgeDays: MIN_AGE_DAYS }).snapshot
    : null;
  return { scoringContract: SCORING_CONTRACT, adjustments: learnWeights(posts), reachModel };
}

export async function loadPosts(): Promise<{ posts: LocalPost[]; learned: Learned | null }> {
  const stored = await chrome.storage.local.get([POSTS_KEY, LEARNED_KEY]);
  return { posts: (stored[POSTS_KEY] as LocalPost[] | undefined) ?? [], learned: (stored[LEARNED_KEY] as Learned | undefined) ?? null };
}

export async function savePosts(posts: LocalPost[]): Promise<Learned> {
  const learned = learn(posts);
  await chrome.storage.local.set({ [POSTS_KEY]: posts, [LEARNED_KEY]: learned });
  return learned;
}

export async function clearPosts(): Promise<void> {
  await chrome.storage.local.remove([POSTS_KEY, LEARNED_KEY]);
}

/** Learns again when an update changed the scoring rules. */
export async function refreshLearned(): Promise<void> {
  const { posts, learned } = await loadPosts();
  if (posts.length > 0 && learned?.scoringContract !== SCORING_CONTRACT) await savePosts(posts);
}
