import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SCORING_CONTRACT } from '@reach/rules-engine';
import { computeForecast } from '../content/forecast-engine';
import { importAnalyticsCsv, localPost, type LocalPost } from './analytics-csv';
import { watchLearned, type Learned } from './learned';
import { clearPosts, learn, loadPosts, MAX_POSTS, mergePosts, refreshLearned, savePosts } from './learner';

const fixture = readFileSync(new URL('./fixtures/account_analytics_content.csv', import.meta.url), 'utf8');
const NOW = new Date('2026-12-01T00:00:00Z');
const result = importAnalyticsCsv(fixture, NOW);
const imported: LocalPost[] = result.ok ? result.posts : [];

describe('learn', () => {
  it('tunes weights and fits a forecast the panel can use', () => {
    const learned = learn(imported, NOW);
    expect(Object.keys(learned.adjustments).length).toBeGreaterThan(0);
    expect(learned.reachModel?.status).toBe('calibrated');
    const forecast = computeForecast({ text: 'What would you change about our onboarding flow?', model: learned.reachModel, hasMedia: false, now: NOW });
    expect(forecast.status).toBe('calibrated');
    expect(forecast.predictedReach).toBeGreaterThan(0);
  });

  it('learns nothing from fewer than five posts', () => {
    const learned = learn(imported.slice(0, 4), NOW);
    expect(learned.adjustments).toEqual({});
    expect(learned.reachModel?.status).not.toBe('calibrated');
  });

  it('tunes weights from undated posts typed in by hand, without a forecast', () => {
    const typed = imported.slice(0, 20).map((post) => localPost({ ...post, id: undefined, createdAt: null }, NOW));
    const learned = learn(typed, NOW);
    expect(Object.keys(learned.adjustments).length).toBeGreaterThan(0);
    expect(learned.reachModel).toBeNull();
  });

  it('keeps numbers read too early out of the forecast, also later', () => {
    const early = imported.slice(0, 10).map((post) => ({ ...post, measuredAt: post.createdAt }));
    expect(learn(early, NOW).reachModel).toBeNull();
  });
});

describe('mergePosts', () => {
  const post = imported[0]!;
  it('does not duplicate a post or go back to older numbers', () => {
    expect(mergePosts([post], [{ ...post, impressions: 1 }])).toEqual([post]);
    expect(mergePosts([post], [{ ...post, impressions: 1 }], false)[0]!.impressions).toBe(1);
  });
  it('keeps the newest posts', () => {
    const many = Array.from({ length: MAX_POSTS + 5 }, (_, i) => localPost({ text: `post ${i}`, impressions: 10, createdAt: Date.UTC(2020, 0, 1) + i * 864e5 }, NOW));
    const kept = mergePosts([], many);
    expect(kept).toHaveLength(MAX_POSTS);
    expect(kept[0]!.text).toBe(`post ${MAX_POSTS + 4}`);
  });
});

describe('storage', () => {
  let stored: Record<string, unknown>;
  beforeEach(() => {
    stored = {};
    const listeners: ((changes: unknown, area: string) => void)[] = [];
    const change = (key: string, value?: unknown) => {
      if (value === undefined) delete stored[key]; else stored[key] = value;
      for (const l of listeners) l({ [key]: { newValue: value } }, 'local');
    };
    vi.stubGlobal('chrome', { storage: {
      onChanged: { addListener: (l: never) => listeners.push(l), removeListener: () => {} },
      local: {
        get: (keys: string | string[], cb?: (r: unknown) => void) => {
          const found = Object.fromEntries([keys].flat().filter((k) => k in stored).map((k) => [k, stored[k]]));
          cb?.(found);
          return Promise.resolve(found);
        },
        set: async (items: Record<string, unknown>) => { for (const [k, v] of Object.entries(items)) change(k, v); },
        remove: async (keys: string[]) => { for (const k of keys) change(k); },
      },
    } });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('tells open tabs about new learning and about deletion', async () => {
    const seen: (Learned | null)[] = [];
    watchLearned((learned) => seen.push(learned));
    const learned = await savePosts(imported.slice(0, 20));
    expect((await loadPosts()).posts).toHaveLength(20);
    await clearPosts();
    expect(seen).toEqual([null, learned, null]);
    expect(stored).toEqual({});
  });

  it('learns again after the scoring rules changed', async () => {
    const learned = await savePosts(imported.slice(0, 20));
    stored.localLearning = { ...learned, scoringContract: SCORING_CONTRACT - 1 };
    await refreshLearned();
    expect((await loadPosts()).learned?.scoringContract).toBe(SCORING_CONTRACT);
  });
});
