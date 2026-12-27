import { describe, expect, it } from 'vitest';
import { formatNumber, metricLabels, type TrackedTweet } from './tracked-tweets';

function tweet(metrics: TrackedTweet['metrics']): TrackedTweet {
  return {
    id: 'tracked-1',
    content: 'Shipping the new billing flow today.',
    reachScore: 72,
    createdAt: '2026-12-22T10:00:00.000Z',
    metrics,
  };
}

describe('metricLabels', () => {
  it('labels the sample the API sends for a tracked tweet', () => {
    // GET /api/tweets/metrics returns `metrics` as a list holding the latest sample.
    const row = tweet([{ views: 12_340, likes: 87, replies: 4, retweets: 9 }]);

    expect(metricLabels(row)).toEqual(['12.3K views', '87 likes', '4 replies']);
  });

  it('shows zero counts once a sample exists', () => {
    expect(metricLabels(tweet([{ views: 0, likes: 0, replies: 0 }]))).toEqual([
      '0 views',
      '0 likes',
      '0 replies',
    ]);
  });

  it('uses the first sample, which is the newest', () => {
    const row = tweet([{ views: 500 }, { views: 100 }]);
    expect(metricLabels(row)).toEqual(['500 views']);
  });

  it('has no labels before the first sample', () => {
    expect(metricLabels(tweet([]))).toEqual([]);
    expect(metricLabels(tweet(undefined))).toEqual([]);
  });
});

describe('formatNumber', () => {
  it('abbreviates thousands and millions', () => {
    expect(formatNumber(999)).toBe('999');
    expect(formatNumber(1_000)).toBe('1.0K');
    expect(formatNumber(15_500)).toBe('15.5K');
    expect(formatNumber(2_340_000)).toBe('2.3M');
  });
});
