import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { ScoreEngine } from '@reach/rules-engine';
import { POST } from './route';

function post(body: unknown): Promise<Response> {
  return POST(new NextRequest('https://api.test/api/analyze', {
    method: 'POST',
    headers: { Authorization: 'Bearer old-session' },
    body: JSON.stringify(body),
  }));
}

describe('/api/analyze', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('returns the rules-engine score and calls no other service', async () => {
    vi.stubEnv('ANTHROPIC_API_KEY', 'unused');
    const network = vi.fn();
    vi.stubGlobal('fetch', network);
    const text = 'What is the one tool you would never give up?';

    const response = await post({ content: text });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.serverDelta).toBe(0);
    expect(body.data.score).toBe(new ScoreEngine().evaluate({ text, platform: 'x', isThread: false, hasMedia: false }).score);
    expect(network).not.toHaveBeenCalled();
  });

  it('answers a missing draft with 400', async () => {
    expect((await post({})).status).toBe(400);
  });
});
