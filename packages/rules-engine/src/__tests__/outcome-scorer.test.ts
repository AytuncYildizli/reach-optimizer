import { describe, expect, it } from 'vitest';
import { calculateOutcomeScore } from '../learning/outcome-scorer';

/** 1,000 views, so `likes: n` is a weighted engagement rate of n / 10 percent. */
const quiet = { likes: 0, retweets: 0, replies: 0, quotes: 0, bookmarks: 0, views: 1000 };

describe('calculateOutcomeScore', () => {
  it('scores a post with no engagement as 0', () => {
    expect(calculateOutcomeScore(quiet)).toBe(0);
  });

  it('spreads typical engagement rates across the scale', () => {
    const at = (likes: number) => calculateOutcomeScore({ ...quiet, likes });

    // 0.1%
    expect(at(1)).toBeGreaterThanOrEqual(10);
    expect(at(1)).toBeLessThanOrEqual(25);
    // 1%
    expect(at(10)).toBeGreaterThanOrEqual(45);
    expect(at(10)).toBeLessThanOrEqual(55);
    // 5%
    expect(at(50)).toBeGreaterThanOrEqual(75);
    expect(at(50)).toBeLessThanOrEqual(85);
    // 10%
    expect(at(100)).toBeGreaterThanOrEqual(90);
    expect(at(100)).toBeLessThanOrEqual(99);
  });

  it('tells an ordinary post from a strong one', () => {
    const ordinary = calculateOutcomeScore({ ...quiet, likes: 3 });
    const strong = calculateOutcomeScore({ ...quiet, likes: 30 });
    expect(strong).toBeGreaterThan(ordinary);
    expect(strong).toBeLessThan(100);
  });

  it('never decreases as engagement grows and tops out at 100', () => {
    let previous = 0;
    for (let likes = 0; likes <= 200; likes += 5) {
      const score = calculateOutcomeScore({ ...quiet, likes });
      expect(score).toBeGreaterThanOrEqual(previous);
      expect(score).toBeLessThanOrEqual(100);
      previous = score;
    }
    expect(calculateOutcomeScore({ ...quiet, likes: 200 })).toBe(100);
  });

  it('weights a reply as 8 likes, a quote as 6, a bookmark as 5, and a repost as 3', () => {
    const likes = (n: number) => calculateOutcomeScore({ ...quiet, likes: n });
    expect(calculateOutcomeScore({ ...quiet, replies: 1 })).toBe(likes(8));
    expect(calculateOutcomeScore({ ...quiet, quotes: 1 })).toBe(likes(6));
    expect(calculateOutcomeScore({ ...quiet, bookmarks: 1 })).toBe(likes(5));
    expect(calculateOutcomeScore({ ...quiet, retweets: 1 })).toBe(likes(3));
  });

  it('stays finite when a post reports engagement but no views', () => {
    expect(calculateOutcomeScore({ ...quiet, likes: 5, views: 0 })).toBe(100);
  });
});
