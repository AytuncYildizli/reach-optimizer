import { describe, expect, it } from 'vitest';
import { buildContext } from '../../context';
import { ScoreEngine } from '../../engine';

const engine = new ScoreEngine();
const input = (text: string) => ({ text, platform: 'x' as const, isThread: false, hasMedia: false });
const longLink = 'https://example.com/report?utm_campaign=' + 'a'.repeat(320);

describe('links count as 23 characters', () => {
  it('measures short and long links alike', () => {
    expect(buildContext(input('See https://t.co/a')).charCount).toBe(27);
    expect(buildContext(input('See ' + longLink)).charCount).toBe(27);
    expect(buildContext(input('See https://example.com.')).charCount).toBe(28);
  });

  it('counts wide characters twice beside a link', () => {
    expect(buildContext(input('你好' + longLink)).charCount).toBe(27);
  });

  it('does not call a short post with a long link a wall of text', () => {
    const { signalScores } = engine.evaluate(input('Our new report is out ' + longLink));
    expect(signalScores.not_dwelled.firedRules).not.toContain('wall_of_text');
    expect(signalScores.retweet.firedRules).toContain('succinct_under_200');
  });

  it('still calls a long post a wall of text', () => {
    const { signalScores } = engine.evaluate(input('word '.repeat(70) + 'https://t.co/a'));
    expect(signalScores.not_dwelled.firedRules).toContain('wall_of_text');
  });
});

describe('keycap emoji after a question', () => {
  const asks = (text: string) => engine.evaluate(input(text)).signalScores.reply.firedRules.includes('ends_with_question');

  it.each(['Which one? 1️⃣', 'Which one? 1️⃣ 2️⃣', 'Which one? #️⃣', 'どれにする？1️⃣', 'Which one? 3\u20e3'])(
    'keeps %j a question', (text) => expect(asks(text)).toBe(true));

  it.each(['Which one? 1', 'Which one? 1️⃣ is mine'])('does not take %j for a question', (text) =>
    expect(asks(text)).toBe(false));
});
