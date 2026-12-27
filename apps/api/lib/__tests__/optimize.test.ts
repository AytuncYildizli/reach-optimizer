import { describe, expect, it } from 'vitest';
import { optimizeDraft, roundLimit } from '../optimize';

/** A scorer backed by a fixed table, so every expected value is stated in the test. */
function scorer(table: Record<string, number>) {
  return (text: string): number => {
    const score = table[text];
    if (score === undefined) throw new Error(`no score for "${text}"`);
    return score;
  };
}

/** A generator that replays one list of rewrites per round and records its seeds. */
function scripted(roundsOfRewrites: string[][]) {
  const seeds: string[] = [];
  const generate = async (seedText: string, round: number): Promise<string[]> => {
    seeds.push(seedText);
    return roundsOfRewrites[round - 1] ?? [];
  };
  return { generate, seeds };
}

describe('optimizeDraft', () => {
  it('returns the rewrite that reaches the target score', async () => {
    const { generate, seeds } = scripted([['great']]);

    const result = await optimizeDraft({
      originalText: 'orig',
      maxRounds: 5,
      score: scorer({ orig: 60, great: 90 }),
      generate,
    });

    expect(result.bestText).toBe('great');
    expect(result.finalScore).toBe(90);
    expect(result.improvement).toBe(30);
    expect(result.originalScore).toBe(60);
    expect(result.rounds).toHaveLength(1);
    expect(seeds).toEqual(['orig']);
  });

  it('seeds each round with the best draft so far and stops on a plateau', async () => {
    const { generate, seeds } = scripted([['a'], ['b'], ['c'], ['never asked for']]);

    const result = await optimizeDraft({
      originalText: 'orig',
      maxRounds: 5,
      score: scorer({ orig: 50, a: 60, b: 70, c: 65 }),
      generate,
    });

    expect(seeds).toEqual(['orig', 'a', 'b']);
    expect(result.bestText).toBe('b');
    expect(result.finalScore).toBe(70);
    expect(result.improvement).toBe(20);
    expect(result.totalGenerated).toBe(3);
    expect(result.rounds.map((r) => [r.round, r.bestText, r.bestScore, r.delta])).toEqual([
      [1, 'a', 60, 10],
      [2, 'b', 70, 20],
      [3, 'b', 70, 20],
    ]);
  });

  it('keeps the original when no rewrite beats it', async () => {
    const { generate, seeds } = scripted([['worse'], ['worse'], ['worse']]);

    const result = await optimizeDraft({
      originalText: 'orig',
      maxRounds: 5,
      score: scorer({ orig: 50, worse: 40 }),
      generate,
    });

    expect(result.bestText).toBe('orig');
    expect(result.finalScore).toBe(50);
    expect(result.improvement).toBe(0);
    // Round 1 gets one retry, then the search stops.
    expect(seeds).toEqual(['orig', 'orig']);
  });

  it('survives a generator that returns nothing', async () => {
    const { generate } = scripted([]);

    const result = await optimizeDraft({
      originalText: 'orig',
      maxRounds: 5,
      score: scorer({ orig: 50 }),
      generate,
    });

    expect(result.bestText).toBe('orig');
    expect(result.totalGenerated).toBe(0);
    expect(result.rounds).toHaveLength(2);
    expect(result.rounds[0].alternatives).toEqual([]);
  });

  it('never runs more rounds than maxRounds', async () => {
    const { generate, seeds } = scripted([['v1'], ['v2'], ['v3']]);

    const result = await optimizeDraft({
      originalText: 'orig',
      maxRounds: 2,
      score: scorer({ orig: 50, v1: 55, v2: 60, v3: 65 }),
      generate,
    });

    expect(seeds).toHaveLength(2);
    expect(result.bestText).toBe('v2');
  });

  it('lists each round\'s rewrites from highest score to lowest', async () => {
    const { generate } = scripted([['low', 'high', 'mid']]);

    const result = await optimizeDraft({
      originalText: 'orig',
      maxRounds: 1,
      score: scorer({ orig: 50, low: 52, mid: 58, high: 64 }),
      generate,
    });

    expect(result.rounds[0].alternatives).toEqual([
      { text: 'high', score: 64 },
      { text: 'mid', score: 58 },
      { text: 'low', score: 52 },
    ]);
    expect(result.bestText).toBe('high');
  });
});

describe('roundLimit', () => {
  it('keeps a requested limit inside 1..5', () => {
    expect(roundLimit(2)).toBe(2);
    expect(roundLimit(2.9)).toBe(2);
    expect(roundLimit(50)).toBe(5);
    expect(roundLimit(0)).toBe(1);
    expect(roundLimit(-3)).toBe(1);
  });

  it('defaults to the maximum when the request has no usable number', () => {
    expect(roundLimit(undefined)).toBe(5);
    expect(roundLimit('3')).toBe(5);
    expect(roundLimit(Number.NaN)).toBe(5);
    expect(roundLimit(Number.POSITIVE_INFINITY)).toBe(5);
  });
});
