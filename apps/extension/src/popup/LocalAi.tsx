import React, { useCallback, useEffect, useState } from 'react';
import { INSTALLER_URL, LOCAL_PROGRAMS, askLocal, localStatus, requestLocalPermission, type LocalError, type LocalProgram } from '../local-ai';

const ERRORS: readonly string[] = ['no_permission', 'no_helper', 'not_installed', 'signed_out', 'timeout'] satisfies LocalError[];
const known = (error: LocalError): LocalError => (ERRORS.includes(error) ? error : 'failed');

type State = 'checking' | 'ready' | 'works' | LocalError;

const buttonStyle: React.CSSProperties = {
  width: '100%', padding: '7px 12px', marginTop: 6, background: '#f5f5f5', color: '#333',
  border: '1px solid #ddd', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer',
};

/** Setup and test for the program chosen in Settings. */
export function LocalAi({ program }: { program: LocalProgram }) {
  const [state, setState] = useState<State>('checking');
  const name = LOCAL_PROGRAMS[program];

  const check = useCallback(async () => {
    setState('checking');
    const status = await localStatus();
    setState(!status.ok ? known(status.error) : status[program] ? 'ready' : 'not_installed');
  }, [program]);

  useEffect(() => {
    void check();
    // Chrome's question can be answered while this is open.
    const recheck = () => void check();
    chrome.permissions.onAdded.addListener(recheck);
    return () => chrome.permissions.onAdded.removeListener(recheck);
  }, [check]);

  const test = async () => {
    setState('checking');
    const answer = await askLocal(program, 'Reply with exactly: ok', 'ping');
    setState(answer.ok ? 'works' : known(answer.error));
  };

  const needsSetup = state === 'no_helper' || state === 'not_installed';
  const good = state === 'ready' || state === 'works';
  const message: Record<State, string> = {
    checking: 'Checking...',
    ready: `${name} is set up. Press Test to see if it answers.`,
    works: `${name} answered. AI features are on.`,
    no_permission: 'Chrome has to let ReachOS talk to a program on this computer.',
    no_helper: INSTALLER_URL
      ? 'The ReachOS helper is not installed. Open the installer, then check again.'
      : 'The ReachOS helper is not installed. See "Use Claude Code or Codex" in the ReachOS README.',
    not_installed: `${name} was not found on this computer. Install it and sign in, then check again.`,
    signed_out: `${name} is not signed in. Open it in a terminal, sign in, then test again.`,
    timeout: `${name} did not answer within a minute. Try again.`,
    failed: `${name} gave an error. Update it, then test again.`,
  };

  return (
    <div style={{ marginBottom: 12 }}>
      <div
        role="status"
        style={{
          background: good ? '#e6f9f0' : '#fff8e6', border: `1px solid ${good ? '#00ba7c' : '#ffd400'}`,
          color: good ? '#00754d' : '#6b5500', borderRadius: 8, padding: 8, fontSize: 11, lineHeight: 1.4,
        }}
      >
        {message[state]}
      </div>
      {state === 'no_permission' && <button style={buttonStyle} onClick={() => void requestLocalPermission()}>Allow</button>}
      {needsSetup && (
        <>
          {INSTALLER_URL && state === 'no_helper' && (
            <button style={buttonStyle} onClick={() => void chrome.tabs.create({ url: INSTALLER_URL })}>Download installer</button>
          )}
          <button style={buttonStyle} onClick={() => void check()}>Check again</button>
        </>
      )}
      {!needsSetup && state !== 'no_permission' && (
        <button style={buttonStyle} onClick={() => void test()} disabled={state === 'checking'}>Test</button>
      )}
      <p style={{ margin: '8px 0 0', fontSize: 10, color: '#666', lineHeight: 1.4 }}>
        Your post goes to {name} on this computer, and from there to {program === 'claude' ? 'Anthropic' : 'OpenAI'}, with your
        own sign-in and plan. ReachOS cannot see that sign-in. AI runs only when you press a button, so the automatic AI
        check is off.
      </p>
    </div>
  );
}

/** Asks Chrome for permission, downloads the installer if the helper is missing, then lists what it found. */
export function ConnectComputer({ onPick }: { onPick: (program: LocalProgram) => void }) {
  const [found, setFound] = useState<LocalProgram[] | null>(null);
  const [waiting, setWaiting] = useState(false);

  const check = async (download: boolean) => {
    const status = await localStatus();
    if (status.ok) {
      setWaiting(false);
      setFound((Object.keys(LOCAL_PROGRAMS) as LocalProgram[]).filter((id) => status[id]));
    } else if (status.error === 'no_helper') {
      setWaiting(true);
      if (download) void chrome.tabs.create({ url: INSTALLER_URL });
    }
  };

  useEffect(() => {
    // Opening the download closes the popup, so look again when it reopens.
    void check(false);
  }, []);

  if (found) {
    return (
      <div style={{ marginBottom: 12, fontSize: 12 }}>
        {found.length === 0 && <p role="status">Neither Claude Code nor Codex was found on this computer.</p>}
        {found.map((id) => (
          <button key={id} style={buttonStyle} onClick={() => onPick(id)}>Use {LOCAL_PROGRAMS[id]}</button>
        ))}
      </div>
    );
  }
  return (
    <div style={{ marginBottom: 12, fontSize: 12 }}>
      {waiting && <p role="status">Open the downloaded installer, then come back here.</p>}
      <button
        style={buttonStyle}
        onClick={async () => { if (await requestLocalPermission()) await check(!waiting); }}
      >
        {waiting ? 'Check again' : 'Connect my computer'}
      </button>
    </div>
  );
}
