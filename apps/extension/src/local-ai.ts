/**
 * AI through Claude Code or Codex on the user's own computer.
 *
 * An extension cannot start programs. Chrome starts a small helper for it
 * (tools/local-ai), which the user installs once. The helper runs the program
 * with the user's own sign-in; the extension never sees that sign-in.
 */
const HELPER = 'com.reachos.local_ai';
const PERMISSION = { permissions: ['nativeMessaging'] } satisfies chrome.permissions.Permissions;

export const LOCAL_PROGRAMS = { claude: 'Claude Code', codex: 'Codex' } as const;
export type LocalProgram = keyof typeof LOCAL_PROGRAMS;

export type LocalError =
  | 'no_permission' // Chrome has not been asked yet, or the user said no
  | 'no_helper' // the helper is not installed for this extension
  | 'not_installed' // the helper did not find the program
  | 'signed_out'
  | 'timeout'
  | 'failed';

export type LocalAnswer<T> = ({ ok: true } & T) | { ok: false; error: LocalError };

export async function getLocalProgram(): Promise<LocalProgram | null> {
  const { aiProvider } = await chrome.storage.local.get('aiProvider');
  return typeof aiProvider === 'string' && Object.hasOwn(LOCAL_PROGRAMS, aiProvider) ? (aiProvider as LocalProgram) : null;
}

/** The programs the helper can run on this system, as in tools/local-ai/install.mjs. */
export async function supportedPrograms(): Promise<LocalProgram[]> {
  const { os } = await chrome.runtime.getPlatformInfo();
  if (os === 'mac') return ['claude', 'codex'];
  return os === 'linux' ? ['claude'] : [];
}

/** Call from a click. Chrome shows its question only then. */
export function requestLocalPermission(): Promise<boolean> {
  return chrome.permissions.request(PERMISSION);
}

async function send<T>(message: object): Promise<LocalAnswer<T>> {
  if (!(await chrome.permissions.contains(PERMISSION))) return { ok: false, error: 'no_permission' };
  try {
    return (await chrome.runtime.sendNativeMessage(HELPER, message)) as LocalAnswer<T>;
  } catch {
    // Not installed, installed for another extension ID, or its Node.js is gone.
    // Running the setup command again fixes all three.
    return { ok: false, error: 'no_helper' };
  }
}

export function askLocal(provider: LocalProgram, system: string, prompt: string) {
  return send<{ text: string }>({ type: 'ask', provider, system, prompt });
}

export function localStatus() {
  return send<Record<LocalProgram, boolean>>({ type: 'status' });
}
