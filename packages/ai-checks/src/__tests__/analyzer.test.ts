import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AIAnalyzer, mergeSlopScore, parseHookQuality } from '../analyzer';

// Unparseable replies are logged; keep the test output readable.
beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('mergeSlopScore', () => {
  it('averages the heuristic with the model score', () => {
    expect(mergeSlopScore(40, '{"score": 80, "verdict": "high"}')).toBe(60);
  });

  it('reads the score past a bracketed citation in the reply', () => {
    expect(mergeSlopScore(40, 'As rated in [2]: {"score": 80}')).toBe(60);
  });

  it('keeps the heuristic when the model score is unusable', () => {
    expect(mergeSlopScore(40, '{"score": "high"}')).toBe(40);
    expect(mergeSlopScore(40, '{"verdict": "high"}')).toBe(40);
    expect(mergeSlopScore(40, '{"score": 250}')).toBe(40);
    expect(mergeSlopScore(40, 'I cannot rate this.')).toBe(40);
    expect(mergeSlopScore(40, null)).toBe(40);
  });
});

describe('parseHookQuality', () => {
  it('returns the rating when overall is a 1-10 number', () => {
    const reply =
      '{"overall": 8, "hook_type": "question", "feedback": "Opens with a clear question."}';
    expect(parseHookQuality(reply)).toMatchObject({
      overall: 8,
      hook_type: 'question',
      feedback: 'Opens with a clear question.',
    });
  });

  it('reads a rating the model wrapped in prose', () => {
    const reply = 'Rating: {"overall": 6, "hook_type": "story", "feedback": "Fine."} ';
    expect(parseHookQuality(reply)?.overall).toBe(6);
  });

  it('returns null when overall is missing or not a 1-10 number', () => {
    expect(parseHookQuality('{"feedback": "no score"}')).toBeNull();
    expect(parseHookQuality('{"overall": "8"}')).toBeNull();
    expect(parseHookQuality('{"overall": 85}')).toBeNull();
    expect(parseHookQuality('{"overall": 0}')).toBeNull();
    expect(parseHookQuality(null)).toBeNull();
  });

  it('fills in the text fields the model left out', () => {
    expect(parseHookQuality('{"overall": 4}')).toMatchObject({
      overall: 4,
      feedback: '',
      hook_type: 'generic',
    });
  });
});

describe('AIAnalyzer.fullAnalysis', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('runs the two checks and makes no rewrite call, whose result no caller reads', async () => {
    const analyzer = new AIAnalyzer('test-key');
    vi.spyOn(analyzer, 'analyzeSlop').mockResolvedValue({ score: 70, verdict: 'high', matches: [] });
    vi.spyOn(analyzer, 'assessHookQuality').mockResolvedValue(null);
    // Both checks are stubbed, so any request left is the rewrite call.
    const network = vi.fn(async () => new Response('{}'));
    vi.stubGlobal('fetch', network);

    const result = await analyzer.fullAnalysis('Let me delve into the landscape.');

    expect(network).not.toHaveBeenCalled();
    expect(result.slopScore).toBe(70);
    expect(result.serverRuleResults).toEqual([
      expect.objectContaining({ ruleId: 'server-ai-slop', triggered: true, points: -7 }),
    ]);
  });

  it('gives no warning and takes no points for a score the panel calls natural', async () => {
    const analyzer = new AIAnalyzer('test-key');
    vi.spyOn(analyzer, 'assessHookQuality').mockResolvedValue(null);
    vi.spyOn(analyzer, 'analyzeSlop')
      .mockResolvedValueOnce({ score: 30, verdict: 'mild', matches: [] })
      .mockResolvedValueOnce({ score: 31, verdict: 'mild', matches: [] });

    expect((await analyzer.fullAnalysis('We built a robust, seamless deployment.')).serverRuleResults).toEqual([]);
    expect((await analyzer.fullAnalysis('We built a robust, seamless deployment.')).serverRuleResults).toHaveLength(1);
  });
});
