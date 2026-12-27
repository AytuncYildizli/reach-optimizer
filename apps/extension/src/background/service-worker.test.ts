import { afterEach, describe, expect, it, vi } from 'vitest';

type Listener = (message: unknown, sender: unknown, sendResponse: (response: unknown) => void) => unknown;

interface Reply {
  ok: boolean;
  status?: number;
  data?: unknown;
}

/** Starts the service worker in a fake browser. Returns a way to message it and the requests it makes. */
async function startWorker(stored: Record<string, unknown>) {
  let listener: Listener = () => undefined;
  vi.stubGlobal('chrome', {
    runtime: {
      onInstalled: { addListener: () => {} },
      onMessage: { addListener: (added: Listener) => { listener = added; } },
    },
    storage: {
      local: {
        get: async (keys: string | string[]) =>
          Object.fromEntries([keys].flat().filter((key) => key in stored).map((key) => [key, stored[key]])),
      },
    },
  });
  const network = vi.fn(async (_url: string, _init?: RequestInit) => Response.json({ success: true }));
  vi.stubGlobal('fetch', network);

  vi.resetModules();
  await import('./service-worker');

  const send = (message: unknown) => new Promise<Reply>((resolve) => listener(message, {}, resolve as (response: unknown) => void));
  return { send, network };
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
  });

  it('still makes requests that carry no body for a signed-out user', async () => {
    const { send, network } = await startWorker({});

    const reply = await send({ type: 'API_REQUEST', endpoint: '/api/health', method: 'GET' });

    expect(reply).toMatchObject({ ok: true, status: 200 });
    expect(network.mock.calls[0]![0]).toBe('https://reach-optimizer.vercel.app/api/health');
  });
});
