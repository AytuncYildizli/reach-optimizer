import { describe, expect, it } from 'vitest';
import type { AuthCallbackResponse } from '@reach/shared-types';
import { loginFailedPage, loginSuccessPage } from '../auth-callback-page';

const PAGE_ORIGIN = 'https://reach.example';

function session(xDisplayName: string): AuthCallbackResponse {
  return {
    success: true,
    token: 'header.payload.signature',
    user: { id: 'user-1', xUsername: 'ada', xDisplayName, xProfileImage: '' },
  };
}

function count(haystack: string, needle: string): number {
  return haystack.split(needle).length - 1;
}

/** Runs the page's inline script against a stand-in browser and records what it did. */
function runPageScript(page: string) {
  const start = page.indexOf('<script>') + '<script>'.length;
  const script = page.slice(start, page.indexOf('</script>'));

  const posted: Array<{ message: unknown; targetOrigin: string }> = [];
  const stored = new Map<string, string>();
  const window = {
    location: { origin: PAGE_ORIGIN },
    opener: {
      postMessage: (message: unknown, targetOrigin: string) => {
        posted.push({ message, targetOrigin });
      },
    },
    close: () => {},
  };
  const localStorage = { setItem: (key: string, value: string) => stored.set(key, value) };
  const neverFires = () => 0;

  new Function('window', 'chrome', 'localStorage', 'setTimeout', script)(
    window,
    undefined,
    localStorage,
    neverFires,
  );
  return { posted, stored };
}

describe('loginSuccessPage', () => {
  it('hands the session only to an opener on its own origin', () => {
    const result = session('Ada Lovelace');
    const { posted } = runPageScript(loginSuccessPage(result));

    expect(posted).toEqual([
      { message: { type: 'REACHOS_AUTH', ...result }, targetOrigin: PAGE_ORIGIN },
    ]);
  });

  it('keeps the session where the same origin can read it back', () => {
    const result = session('Ada Lovelace');
    const { stored } = runPageScript(loginSuccessPage(result));

    expect(JSON.parse(stored.get('reachos_auth') ?? 'null')).toEqual(result);
  });

  it('does not let a display name break out of the script block', () => {
    const hostileName = '</script><script>alert(document.cookie)</script><!--';
    const page = loginSuccessPage(session(hostileName));

    expect(count(page, '<script>')).toBe(1);
    expect(count(page, '</script>')).toBe(1);
    expect(page).not.toContain('<!--');

    const { posted } = runPageScript(page);
    expect(posted[0].message).toMatchObject({ user: { xDisplayName: hostileName } });
  });
});

describe('loginFailedPage', () => {
  it('reports the failure and runs no script', () => {
    const page = loginFailedPage();

    expect(page).toContain('Login Failed');
    expect(page).not.toContain('<script');
    expect(page).not.toContain('Login Successful');
  });
});
