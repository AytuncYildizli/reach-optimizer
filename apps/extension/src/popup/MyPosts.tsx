import React, { useEffect, useState } from 'react';
import { MIN_POSTS_TO_LEARN, SCORING_CONTRACT } from '@reach/rules-engine';
import { formatNumber } from '../content/forecast-engine';
import { importAnalyticsCsv, localPost, parseCount, type ImportProblem, type LocalPost } from '../learning/analytics-csv';
import type { Learned } from '../learning/learned';
import { clearPosts, loadPosts, mergePosts, savePosts } from '../learning/learner';

const MAX_FILE_BYTES = 10 * 1024 * 1024;

const PROBLEMS: Record<ImportProblem, string> = {
  empty: 'This file is empty.',
  no_text_column: 'No post text column. Export from the Content tab, with X set to English.',
  no_impressions_column: 'No Impressions column in this file.',
  no_rows: 'No posts with numbers in this file. Replies are left out.',
};

const COUNT_FIELDS = [['impressions', 'Views'], ['likes', 'Likes'], ['replies', 'Replies'], ['retweets', 'Reposts']] as const;
const EMPTY_FORM = { text: '', date: '', impressions: '', likes: '', replies: '', retweets: '' };

const button: React.CSSProperties = { padding: '7px 14px', borderRadius: 20, border: '1px solid #ddd', background: '#fff', color: '#333', fontSize: 12, cursor: 'pointer' };
const primary: React.CSSProperties = { ...button, background: '#1d9bf0', borderColor: '#1d9bf0', color: '#fff', fontWeight: 700 };
const field: React.CSSProperties = { width: '100%', boxSizing: 'border-box', padding: '6px 8px', border: '1px solid #ddd', borderRadius: 8, fontSize: 12, fontFamily: 'inherit' };
const muted: React.CSSProperties = { fontSize: 11, color: '#666', lineHeight: 1.5, margin: '0 0 10px' };

export function MyPosts({ inTab }: { inTab: boolean }) {
  const [posts, setPosts] = useState<LocalPost[]>([]);
  const [learned, setLearned] = useState<Learned | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [adding, setAdding] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  useEffect(() => {
    void loadPosts().then(async (stored) => {
      setPosts(stored.posts);
      setLearned(stored.posts.length > 0 && stored.learned?.scoringContract !== SCORING_CONTRACT ? await savePosts(stored.posts) : stored.learned);
    });
  }, []);

  const save = async (incoming: LocalPost[], done: string, keepLarger = true) => {
    setBusy(true);
    setMessage('Learning...');
    // Let the message paint before fitting.
    await new Promise((resolve) => setTimeout(resolve, 30));
    try {
      const next = mergePosts((await loadPosts()).posts, incoming, keepLarger);
      setLearned(await savePosts(next));
      setPosts(next);
      setMessage(done);
      return true;
    } catch {
      setMessage('Could not save these posts.');
      return false;
    } finally {
      setBusy(false);
    }
  };

  const onFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) return setMessage('This file is too large.');
    const result = importAnalyticsCsv(await file.text());
    if (!result.ok) return setMessage(PROBLEMS[result.problem]);
    const left = [result.replies && `replies (${result.replies})`, result.skipped && `unusable rows (${result.skipped})`].filter(Boolean).join(', ');
    await save(result.posts, `Imported ${result.posts.length} posts.${left ? ` Left out: ${left}.` : ''}`);
  };

  const onAdd = async (event: React.FormEvent) => {
    event.preventDefault();
    const impressions = parseCount(form.impressions);
    if (!form.text.trim() || !impressions) return setMessage('Enter the post text and its views.');
    const date = form.date ? Date.parse(form.date) : NaN;
    const post = localPost({
      text: form.text, impressions, createdAt: Number.isNaN(date) ? null : date,
      likes: parseCount(form.likes) ?? 0, replies: parseCount(form.replies) ?? 0, retweets: parseCount(form.retweets) ?? 0,
    });
    if (await save([post], 'Post added.', false)) setForm(EMPTY_FORM);
  };

  const onClear = async () => {
    if (!confirming) return setConfirming(true);
    await clearPosts();
    setPosts([]);
    setLearned(null);
    setConfirming(false);
    setMessage('All posts deleted.');
  };

  const adjusted = Object.keys(learned?.adjustments ?? {}).length;
  const model = learned?.reachModel;
  const set = (key: keyof typeof EMPTY_FORM) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [key]: e.target.value });

  return (
    <div style={{ padding: 16 }}>
      {posts.length === 0 ? (
        <p style={{ ...muted, fontSize: 12, color: '#333' }}>
          Import your X analytics export to tune the score to your account. It stays on this device.
        </p>
      ) : (
        <div data-testid="summary" style={{ background: '#f0f7ff', borderRadius: 10, padding: 10, marginBottom: 10, fontSize: 12, lineHeight: 1.6 }}>
          <strong>{posts.length} posts</strong> on this device<br />
          {posts.length < MIN_POSTS_TO_LEARN ? `Learning starts at ${MIN_POSTS_TO_LEARN} posts.` : `${adjusted} signals tuned to your account.`}<br />
          <span title={model?.reason}>
            {model?.status === 'calibrated' ? 'Reach forecast is on.' : 'Reach forecast: not yet (needs about 70 dated posts).'}
          </span>
        </div>
      )}

      <div style={{ display: 'flex', gap: 6, marginBottom: 8, flexWrap: 'wrap' }}>
        {inTab ? (
          <label style={primary}>
            Import CSV
            <input type="file" accept=".csv,text/csv" onChange={onFile} disabled={busy} style={{ display: 'none' }} />
          </label>
        ) : (
          // A file picker can close the popup, so importing happens in a tab.
          <button style={primary} onClick={() => void chrome.tabs.create({ url: chrome.runtime.getURL('src/popup/index.html#posts') })}>Import CSV</button>
        )}
        <button style={button} onClick={() => setAdding(!adding)}>Add by hand</button>
      </div>
      <p style={muted}>
        CSV: <a href="https://x.com/i/account_analytics/content" target="_blank" rel="noopener noreferrer">X Analytics</a>, Content tab, download (usually needs X Premium). No export? Add posts by hand.
      </p>
      {message && <p role="status" style={{ ...muted, color: '#333' }}>{message}</p>}

      {adding && (
        <form onSubmit={onAdd} style={{ display: 'grid', gap: 6, marginBottom: 10 }}>
          <textarea aria-label="Post text" placeholder="Post text" rows={3} value={form.text} onChange={set('text')} style={field} />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
            {COUNT_FIELDS.map(([key, label]) => (
              <input key={key} aria-label={label} placeholder={label} inputMode="numeric" value={form[key]} onChange={set(key)} style={field} />
            ))}
          </div>
          <label style={{ fontSize: 11, color: '#666' }}>
            Posted on (optional, for the forecast)
            <input type="date" value={form.date} onChange={set('date')} style={field} />
          </label>
          <button type="submit" style={primary} disabled={busy}>Add post</button>
        </form>
      )}

      {posts.slice(0, inTab ? 50 : 5).map((post) => (
        <div key={post.id} style={{ padding: '8px 0', borderBottom: '1px solid #f0f0f0', fontSize: 12, color: '#333' }}>
          <div>{post.text.length > 80 ? post.text.slice(0, 80) + '...' : post.text}</div>
          <div style={{ fontSize: 10, color: '#666', marginTop: 3 }}>
            {formatNumber(post.impressions)} views · {formatNumber(post.likes)} likes · {formatNumber(post.replies)} replies
          </div>
        </div>
      ))}
      {posts.length > 0 && (
        <button style={{ ...button, marginTop: 12, color: '#c00' }} onClick={onClear} onBlur={() => setConfirming(false)}>
          {confirming ? 'Click again to delete' : 'Delete all posts'}
        </button>
      )}
    </div>
  );
}
