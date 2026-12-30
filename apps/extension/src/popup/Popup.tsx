import React, { useState, useEffect } from 'react';
import { LOCALES } from '../content/i18n';
import { INSTALLER_URL, LOCAL_PROGRAMS, getLocalProgram, requestLocalPermission, supportedPrograms, type LocalProgram } from '../local-ai';
import { ConnectComputer, LocalAi } from './LocalAi';
import { MyPosts } from './MyPosts';

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------
const tabBarStyle: React.CSSProperties = {
  display: 'flex',
  borderBottom: '1px solid #eee',
  marginBottom: 0,
};

function tabStyle(active: boolean): React.CSSProperties {
  return {
    flex: 1,
    padding: '10px 0',
    textAlign: 'center',
    fontSize: 13,
    fontWeight: active ? 700 : 500,
    color: active ? '#1d9bf0' : '#666',
    background: 'none',
    border: 'none',
    borderBottom: active ? '2px solid #1d9bf0' : '2px solid transparent',
    cursor: 'pointer',
    transition: 'color 0.2s, border-color 0.2s',
  };
}

// ---------------------------------------------------------------------------
// SettingsTab — BYOK
// ---------------------------------------------------------------------------
function SettingsTab() {
  const [anthropicKey, setAnthropicKey] = useState('');
  const [locale, setLocale] = useState('');
  const [program, setProgram] = useState<LocalProgram | null>(null);
  const [programs, setPrograms] = useState<LocalProgram[]>([]);
  const [showKey, setShowKey] = useState(false);
  const [saved, setSaved] = useState(false);
  const [keyTestResult, setKeyTestResult] = useState<'ok' | 'fail' | null>(null);

  useEffect(() => {
    chrome.runtime.sendMessage({ type: 'GET_SETTINGS' }, (response) => {
      if (response?.anthropicKey) setAnthropicKey(response.anthropicKey);
    });
    chrome.storage.local.get('locale', (r) => setLocale((r.locale as string) ?? ''));
    void getLocalProgram().then(setProgram);
    void supportedPrograms().then(setPrograms);
  }, []);

  const handleSave = () => {
    const key = anthropicKey.trim();
    chrome.runtime.sendMessage({ type: 'SET_SETTINGS', anthropicKey: key }, () => {
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    });
  };

  const handleTestKey = () => {
    setKeyTestResult(null);
    // Pass the currently-typed key explicitly so users can validate a new
    // key before saving. Without this, the service worker would read the
    // previously-saved key from chrome.storage and show "Invalid key" on
    // first-time setup until the user clicked Save first.
    chrome.runtime.sendMessage(
      {
        type: 'DIRECT_ANTHROPIC',
        systemPrompt: 'Reply with exactly: ok',
        userPrompt: 'ping',
        apiKeyOverride: anthropicKey.trim() || undefined,
      },
      (response) => {
        setKeyTestResult(response?.ok ? 'ok' : 'fail');
      },
    );
  };

  const handleLocale = (value: string) => {
    setLocale(value);
    chrome.storage.local.set({ locale: value });
  };

  const handleProgram = (value: LocalProgram | '') => {
    // Save first: Chrome's question can close this popup.
    chrome.storage.local.set({ aiProvider: value });
    setProgram(value || null);
    if (value) void requestLocalPermission();
  };

  const handleReset = () => {
    handleLocale('');
    handleProgram('');
    setAnthropicKey('');
    chrome.runtime.sendMessage({ type: 'SET_SETTINGS', anthropicKey: '' });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const hasKey = anthropicKey.trim().length > 0;
  const mode = hasKey || program ? 'byok' : 'local';

  return (
    <div style={{ padding: 16 }}>
      {/* Mode indicator */}
      <div style={{
        background: mode === 'byok' ? '#e6f9f0' : '#fff8e6',
        border: `1px solid ${mode === 'byok' ? '#00ba7c' : '#ffd400'}`,
        borderRadius: 8, padding: 8, marginBottom: 12,
      }}>
        <div style={{ fontSize: 11, fontWeight: 700, color: mode === 'byok' ? '#00754d' : '#8a6d00' }}>
          {program ? `AI Through ${LOCAL_PROGRAMS[program]}` : hasKey ? 'AI Enabled (Your Key)' : 'Local Only (25 Signals)'}
        </div>
        <div style={{ fontSize: 10, color: mode === 'byok' ? '#00754d' : '#8a6d00', lineHeight: 1.4 }}>
          {program
            ? 'Rewrites and first replies use the program on this computer. Your drafts are not sent to our servers.'
            : hasKey
            ? 'Rewrites, AI checks and suggested replies use your Anthropic key directly. Your drafts are not sent to our servers.'
            : 'Add your Anthropic API key below to enable optional AI features.'}
        </div>
      </div>

      {INSTALLER_URL && !program && programs.length > 0 && <ConnectComputer onPick={handleProgram} />}
      {(program || (programs.length > 0 && !INSTALLER_URL)) && <label style={{ display: 'block', marginBottom: 12, fontSize: 13, fontWeight: 700 }}>
        AI runs with
        <select
          value={program ?? ''}
          onChange={(e) => handleProgram(e.target.value as LocalProgram | '')}
          style={{ display: 'block', width: '100%', marginTop: 6, padding: '8px 10px', border: '1px solid #ddd', borderRadius: 8, fontSize: 12, background: '#fff', color: 'inherit' }}
        >
          <option value="">My Anthropic API key</option>
          {(programs.length > 0 || !program ? programs : [program]).map((id) => <option key={id} value={id}>{LOCAL_PROGRAMS[id]} on this computer</option>)}
        </select>
      </label>}
      {program && <LocalAi key={program} program={program} />}

      {/* Anthropic API Key (primary BYOK) */}
      {!program && <>
      <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Your API Key</div>
      <div style={{ fontSize: 10, color: '#666', marginBottom: 6, lineHeight: 1.4 }}>
        Get your key from console.anthropic.com. After you save it, ReachOS automatically sends your drafts to Anthropic to check them as you write, and also sends drafts for rewrites and replies you request. Imported posts stay on your device.{' '}
        <a href="https://reach-optimizer.vercel.app/privacy" target="_blank" rel="noopener noreferrer">Privacy policy</a>
      </div>
      <div style={{ position: 'relative', marginBottom: 6 }}>
        <input
          type={showKey ? 'text' : 'password'}
          value={anthropicKey}
          onChange={(e) => setAnthropicKey(e.target.value)}
          placeholder="sk-ant-..."
          style={{
            width: '100%',
            padding: '8px 36px 8px 10px',
            border: '1px solid #ddd',
            borderRadius: 8,
            fontSize: 12,
            boxSizing: 'border-box',
          }}
        />
        <button
          onClick={() => setShowKey(!showKey)}
          style={{
            position: 'absolute', right: 6, top: '50%', transform: 'translateY(-50%)',
            background: 'none', border: 'none', cursor: 'pointer', fontSize: 14, color: '#999',
          }}
        >
          {showKey ? '\u{1F441}' : '\u{1F512}'}
        </button>
      </div>
      <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
        <button onClick={handleSave} style={{
          flex: 1, padding: '7px 12px', background: '#1d9bf0', color: '#fff',
          border: 'none', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer',
        }}>
          {saved ? 'Saved!' : 'Save'}
        </button>
        {hasKey && (
          <button onClick={handleTestKey} style={{
            flex: 1, padding: '7px 12px', background: '#f5f5f5', color: '#333',
            border: '1px solid #ddd', borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: 'pointer',
          }}>
            Test Key
          </button>
        )}
      </div>
      {keyTestResult === 'ok' && (
        <div style={{ background: '#e6f9f0', border: '1px solid #00ba7c', borderRadius: 8, padding: 6, fontSize: 10, color: '#00754d', marginBottom: 8 }}>
          API key works.
        </div>
      )}
      {keyTestResult === 'fail' && (
        <div style={{ background: '#fee', border: '1px solid #fcc', borderRadius: 8, padding: 6, fontSize: 10, color: '#c00', marginBottom: 8 }}>
          Invalid key or API error. Check your key at console.anthropic.com.
        </div>
      )}
      </>}

      <label style={{ display: 'block', borderTop: '1px solid #eee', padding: '12px 0', fontSize: 13, fontWeight: 700 }}>
        Panel language
        <select
          value={locale}
          onChange={(e) => handleLocale(e.target.value)}
          style={{ display: 'block', width: '100%', marginTop: 6, padding: '8px 10px', border: '1px solid #ddd', borderRadius: 8, fontSize: 12, background: '#fff', color: 'inherit' }}
        >
          <option value="">Automatic (same as X)</option>
          {Object.entries(LOCALES).map(([code, name]) => <option key={code} value={code} lang={code}>{name}</option>)}
        </select>
      </label>

      <button onClick={handleReset} style={{
        width: '100%', padding: '6px 12px', marginTop: 12, background: 'transparent', color: '#999',
        border: '1px solid #eee', borderRadius: 8, fontSize: 11, cursor: 'pointer',
      }}>
        Reset all settings
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Popup (main export)
// ---------------------------------------------------------------------------
export function Popup() {
  const [activeTab, setActiveTab] = useState<'status' | 'posts' | 'settings'>('status');

  if (window.location.hash === '#posts') {
    return <div style={{ width: 480, padding: 16 }}><h1 style={{ fontSize: 18, margin: '0 16px' }}>My Posts</h1><MyPosts inTab /></div>;
  }

  return (
    <div style={{ width: 320 }}>
      <div style={tabBarStyle}>
        <button style={tabStyle(activeTab === 'status')} onClick={() => setActiveTab('status')}>
          Home
        </button>
        <button style={tabStyle(activeTab === 'posts')} onClick={() => setActiveTab('posts')}>
          My Posts
        </button>
        <button style={tabStyle(activeTab === 'settings')} onClick={() => setActiveTab('settings')}>
          Settings
        </button>
      </div>
      {activeTab === 'settings' ? (
        <SettingsTab />
      ) : activeTab === 'posts' ? (
        <MyPosts inTab={false} />
      ) : (
        <div style={{ padding: 20 }}>
          <h1 style={{ fontSize: 18, margin: '0 0 4px', fontWeight: 800 }}>ReachOS</h1>
          <p style={{ fontSize: 12, color: '#666', margin: '0 0 8px' }}>
            Open-source Reach Optimizer
          </p>

          <div style={{
            background: '#e6f9f0',
            border: '1px solid #00ba7c',
            borderRadius: 10,
            padding: 12,
            marginBottom: 16,
          }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#00754d', marginBottom: 4 }}>
              Active
            </div>
            <div style={{ fontSize: 11, color: '#00754d', lineHeight: 1.5 }}>
              Open X.com and start typing a tweet. ReachOS scores your content in real-time using 25 signal predictors.
            </div>
          </div>

          <div style={{
            background: '#f5f5f5',
            borderRadius: 10,
            padding: 12,
            marginBottom: 12,
          }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#333', marginBottom: 6 }}>
              What you get
            </div>
            <div style={{ fontSize: 11, color: '#555', lineHeight: 1.6 }}>
              {'\u2705'} Real-time Reach Score (0-100)<br/>
              {'\u2705'} 25-signal breakdown: Engagement, Curiosity, Dwell, Risk<br/>
              {'\u2705'} Reach Forecast with What-If Scenarios<br/>
              {'\u2705'} X-Ray Mode (score every tweet on timeline)<br/>
              {'\u{1F511}'} Turn on AI features in Settings: your Anthropic key, Claude Code or Codex
            </div>
          </div>

          <a
            href="https://github.com/AytuncYildizli/reach-optimizer"
            target="_blank"
            rel="noopener noreferrer"
            style={{ display: 'block', textAlign: 'center', fontSize: 11, color: '#999', textDecoration: 'none' }}
          >
            Open source on GitHub {'\u2192'}
          </a>
        </div>
      )}
    </div>
  );
}
