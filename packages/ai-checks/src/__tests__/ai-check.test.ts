import { describe, expect, it } from 'vitest';
import { AI_CHECK_LIMITS, AI_CHECK_SYSTEM, aiCheckPrompt, aiCheckTip, parseAiCheck } from '@reach/shared-types';

describe('AI check answers', () => {
  it('reads the score and the changes, also inside a code block', () => {
    expect(parseAiCheck('```json\n{"slopScore": 68, "changes": [{"quote": "Small numbers, big lessons.", "do": "Cut it."}]}\n```')).toEqual({
      score: 68,
      changes: [{ quote: 'Small numbers, big lessons.', do: 'Cut it.' }],
    });
  });

  it('keeps the score in range and drops changes it cannot show', () => {
    const answer = { slopScore: 140, changes: [null, { quote: 'a' }, { quote: 'b', do: ' ' }, { quote: 'c', do: 'x' }, { quote: 'd', do: 'y' }, { quote: 'e', do: 'z' }] };
    expect(parseAiCheck(JSON.stringify(answer))).toEqual({ score: 100, changes: [{ quote: 'c', do: 'x' }, { quote: 'd', do: 'y' }] });
  });

  it('gives nothing for an answer that is not the JSON it asked for', () => {
    for (const answer of ['', 'I cannot help with that.', '{"score": 5}', '{"slopScore": "high"}', '{broken']) expect(parseAiCheck(answer)).toBeNull();
  });

  it('gives a post that reads like a person no tip, and warns only for a high score', () => {
    const changes = [{ quote: 'Let that sink in', do: 'Cut it.' }];
    expect(aiCheckTip({ score: 30, changes })).toBeNull();
    expect(aiCheckTip({ score: 80, changes: [] })).toBeNull();
    expect(aiCheckTip({ score: 45, changes })).toMatchObject({ severity: 'info', description: '"Let that sink in": Cut it.' });
    expect(aiCheckTip({ score: 61, changes })?.severity).toBe('warning');
  });

  it('asks the model to score on the limits the panel uses', () => {
    const { person, signs } = AI_CHECK_LIMITS;
    expect(AI_CHECK_SYSTEM).toContain(`0 to ${person} reads like a person, ${person + 1} to ${signs} has some signs, ${signs + 1} to 100 reads like AI`);
  });

  it('sends the post as it was written', () => {
    expect(aiCheckPrompt('he said "no"\nok')).toContain('he said "no"\nok');
  });
});
