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
  const badge = vi.fn();
  vi.stubGlobal('chrome', {
    action: { setBadgeText: ({ text }: { text: string }) => badge(text), setBadgeBackgroundColor: () => {} },
    runtime: {
      onInstalled: { addListener: () => {} },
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
  return { send, network, badge };
}

/** A session token that runs out at this moment. */
function tokenUntil(ms: number): string {
  return `h.${btoa(JSON.stringify({ userId: 'u', exp: Math.floor(ms / 1000) })).replace(/=+$/, '')}.s`;
}

const draftRequest = {
  type: 'API_REQUEST',
  endpoint: '/api/suggest',
  method: 'POST',
  body: { content: 'my unsent draft', type: 'self-reply' },
};

describe('API_REQUEST', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('does not send a draft to the server for a user who is not signed in', async () => {
    const { send, network } = await startWorker({});

    const reply = await send(draftRequest);

    expect(network).not.toHaveBeenCalled();
    expect(reply).toMatchObject({ ok: false, status: 401 });
  });

  it('sends the draft with the token for a signed-in user', async () => {
    const { send, network } = await startWorker({ authToken: 'token-1', apiBase: 'https://reach.example' });

    const reply = await send(draftRequest);

    expect(reply).toMatchObject({ ok: true, status: 200 });
    expect(network).toHaveBeenCalledTimes(1);
    const [url, init] = network.mock.calls[0]!;
    expect(url).toBe('https://reach.example/api/suggest');
    expect(init?.headers).toMatchObject({ Authorization: 'Bearer token-1' });
    expect(JSON.parse(String(init?.body))).toEqual(draftRequest.body);
    expect(init?.signal).toBeInstanceOf(AbortSignal);
  });

  it('asks the server nothing at all for a user who is not signed in', async () => {
    const { send, network } = await startWorker({});

    const reply = await send({ type: 'API_REQUEST', endpoint: '/api/account-health', method: 'GET' });

    expect(network).not.toHaveBeenCalled();
    expect(reply).toMatchObject({ ok: false, status: 401 });
  });

  it('signs out when the session has run out, and sends nothing', async () => {
    const stored = { authToken: tokenUntil(Date.now() - 1000), userInfo: {}, anthropicKey: 'kept' };
    const { send, network } = await startWorker(stored);

    const reply = await send(draftRequest);

    expect(network).not.toHaveBeenCalled();
    expect(reply).toMatchObject({ ok: false, status: 401 });
    expect(stored).toEqual({ anthropicKey: 'kept' });
  });

  it('uses a session that has not run out', async () => {
    const { send, network } = await startWorker({ authToken: tokenUntil(Date.now() + 60_000) });

    await send(draftRequest);

    expect(network).toHaveBeenCalledTimes(1);
  });

  it('signs out when the server refuses the session', async () => {
    const stored = { authToken: 'token-1', userInfo: {} };
    const { send } = await startWorker(stored, () => Response.json({ success: false }, { status: 401 }));

    expect(await send(draftRequest)).toMatchObject({ ok: false, status: 401 });
    expect(stored).toEqual({});
  });

  it('keeps a session that started while the old one was refused', async () => {
    const stored: Record<string, unknown> = { authToken: 'token-1' };
    const { send } = await startWorker(stored, () => {
      stored.authToken = 'token-2';
      return Response.json({ success: false }, { status: 401 });
    });

    await send(draftRequest);

    expect(stored).toEqual({ authToken: 'token-2' });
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
