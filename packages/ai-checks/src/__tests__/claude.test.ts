import { describe, expect, it, vi } from 'vitest';
import type Anthropic from '@anthropic-ai/sdk';
import { claudeText } from '@reach/shared-types';
import { analyzeWithClaude } from '../claude-client';

function clientAnswering(message: unknown) {
  const create = vi.fn().mockResolvedValue(message);
  return { create, client: { messages: { create } } as unknown as Anthropic };
}

describe('Claude Haiku 5.5 requests', () => {
  it('sends the model and effort, and none of the parameters it rejects', async () => {
    const { client, create } = clientAnswering({ content: [{ type: 'text', text: 'ok' }] });
    await analyzeWithClaude(client, 'system', 'user');
    const body = create.mock.calls[0]![0];
    expect(body.model).toBe('claude-haiku-5-5');
    expect(body.output_config).toEqual({ effort: 'low' });
    expect(body).not.toHaveProperty('temperature');
    expect(body).not.toHaveProperty('top_p');
    expect(body).not.toHaveProperty('top_k');
  });

  it('reads the answer after a thinking block', async () => {
    const { client } = clientAnswering({
      content: [{ type: 'thinking', thinking: '', signature: 's' }, { type: 'text', text: '{"score": 3}' }],
    });
    expect(await analyzeWithClaude(client, 's', 'u')).toBe('{"score": 3}');
  });

  it('returns nothing when the model declines or runs out of room', async () => {
    const { client } = clientAnswering({ stop_reason: 'refusal', content: [] });
    expect(await analyzeWithClaude(client, 's', 'u')).toBeNull();
    expect(claudeText({ stop_reason: 'max_tokens', content: [{ type: 'thinking', thinking: '' }] })).toBe('');
    expect(claudeText({ error: 'x' })).toBe('');
  });
});
