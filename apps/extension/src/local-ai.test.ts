import { afterEach, describe, expect, it, vi } from 'vitest';
import { supportedPrograms } from './local-ai';

function browser(os: string, fromStore: boolean) {
  vi.stubGlobal('chrome', {
    runtime: {
      getPlatformInfo: async () => ({ os }),
      getManifest: () => (fromStore ? { update_url: 'https://clients2.google.com/service/update2/crx' } : {}),
    },
  });
}

afterEach(() => vi.unstubAllGlobals());

describe('local AI programs', () => {
  it('are hidden in the store build until there is an installer', async () => {
    browser('mac', true);
    expect(await supportedPrograms('')).toEqual([]);
  });

  it('are offered to developers in an unpacked build', async () => {
    browser('mac', false);
    expect(await supportedPrograms('')).toEqual(['claude', 'codex']);
    browser('linux', false);
    expect(await supportedPrograms('')).toEqual(['claude']);
    browser('win', false);
    expect(await supportedPrograms('')).toEqual([]);
  });

  it('are offered on macOS once the installer exists', async () => {
    browser('mac', true);
    expect(await supportedPrograms('https://example.com/helper.pkg')).toEqual(['claude', 'codex']);
    browser('linux', true);
    expect(await supportedPrograms('https://example.com/helper.pkg')).toEqual([]);
  });
});
