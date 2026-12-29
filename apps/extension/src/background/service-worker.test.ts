import { afterEach, describe, expect, it, vi } from 'vitest';

type Listener = (message: unknown, sender: unknown, sendResponse: (response: unknown) => void) => unknown;

interface Reply {
  ok: boolean;
  status?: number;
  data?: unknown;
}

/** Starts the service worker in a fake browser. Returns a way to message it and the requests it makes. */
async function startWorker(stored: Record<string, unknown>, answer = () => Response.json({ success: true })) {
  let listener: Listener = () => undefined;
  let install = () => {};
  const badge = vi.fn();
  vi.stubGlobal('chrome', {
    action: { setBadgeText: ({ text }: { text: string }) => badge(text), setBadgeBackgroundColor: () => {} },
    runtime: {
      onInstalled: { addListener: (added: () => void) => { install = added; } },
      onMessage: { addListener: (added: Listener) => { listener = added; } },
    },
    storage: {
      local: {
        get: async (keys: string | string[]) =>
          Object.fromEntries([keys].flat().filter((key) => key in stored).map((key) => [key, stored[key]])),
        remove: async (keys: string[]) => { for (const key of keys) delete stored[key]; },
      },
    },
  });
  const network = vi.fn(async (_url: string, _init?: RequestInit) => answer());
  vi.stubGlobal('fetch', network);

  vi.resetModules();
  await import('./service-worker');

  const send = (message: unknown) => new Promise<Reply>((resolve) => listener(message, {}, resolve as (response: unknown) => void));
  return { send, network, badge, install: () => install() };
}

describe('sign-in leftovers', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('drops an old session on update and keeps the user\'s key', async () => {
    const stored = { authToken: 'old', userInfo: {}, apiBase: 'https://reach.example', accountHealth: {}, learnedWeights: {}, anthropicKey: 'kept' };
    const { install, network } = await startWorker(stored);

    install();

    expect(stored).toEqual({ anthropicKey: 'kept' });
    expect(network).not.toHaveBeenCalled();
  });

  it('sends nothing to a server, even with an old session stored', async () => {
    const { send, network } = await startWorker({ authToken: 'old', apiBase: 'https://reach.example' });

    await send({ type: 'API_REQUEST', endpoint: '/api/suggest', method: 'POST', body: { content: 'my unsent draft' } });
    const reply = await send({ type: 'DIRECT_ANTHROPIC', systemPrompt: 's', userPrompt: 'my unsent draft' });

    expect(network).not.toHaveBeenCalled();
    expect(reply).toMatchObject({ ok: false, noKey: true });
  });
});

describe('UPDATE_BADGE', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows the score of a draft, zero included, and nothing without a draft', async () => {
    const { send, badge } = await startWorker({});

    for (const score of [72, 0, null]) await send({ type: 'UPDATE_BADGE', score });

    expect(badge.mock.calls.flat()).toEqual(['72', '0', '']);
  });
});
