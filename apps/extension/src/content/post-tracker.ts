/**
 * PostTracker: links a scored draft to the post it became.
 *
 * A draft counts as posted only when the post itself shows up on the page:
 * written by the signed-in X account, after the draft, with the draft's text.
 * The page address is never used. On the home page it has no post ID, and on
 * another post's page it holds the ID of the post being replied to.
 */

export interface Draft {
  text: string;
  score: number;
  predictedReach: number;
  /** When the text was last edited (ms). */
  editedAt: number;
}

export interface OwnPost {
  draft: Draft;
  url: string;
  postedAt: Date;
}

const MAX_WAITING = 20;
const KEY_LENGTH = 100;
const MIN_KEY_LENGTH = 5;
// The post time comes from X's clock and the draft time from this computer's.
const CLOCK_SKEW_MS = 60_000;
// Post IDs hold their creation time: milliseconds since this moment, above 22 low bits.
const POST_ID_EPOCH_MS = 1_288_834_974_657;

const waiting = new Map<string, Draft>();
let onOwnPost: ((post: OwnPost) => void) | null = null;

export function setupPostTracker(callback: (post: OwnPost) => void): void {
  onOwnPost = callback;
}

/**
 * Text up to the first link, letters and digits only. X shortens links, draws
 * emoji as images and cuts long posts, so the rest cannot be compared.
 */
function textKey(text: string): string {
  return text
    .split(/https?:\/\//i)[0]!
    .normalize('NFC')
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, '')
    .slice(0, KEY_LENGTH);
}

/** Call when a draft leaves the composer: posted, closed or deleted. */
export function draftLeftComposer(draft: Draft): void {
  const key = textKey(draft.text);
  if (key.length < MIN_KEY_LENGTH) return;
  waiting.delete(key);
  waiting.set(key, draft);
  if (waiting.size > MAX_WAITING) waiting.delete(waiting.keys().next().value!);
}

function postedAt(id: string): Date {
  return new Date(Number(BigInt(id) >> 22n) + POST_ID_EPOCH_MS);
}

/** Call for every post on the page. `href` is the post's own link. */
export function postSeen(href: string | null | undefined, text: string): void {
  if (waiting.size === 0 || !href) return;
  const [, handle, id] = href.match(/^(?:https:\/\/(?:x|twitter)\.com)?\/(\w+)\/status\/(\d+)/) ?? [];
  if (!handle || !id) return;
  // The main menu links to the profile of the account that is signed in.
  if (!document.querySelector(`nav a[href="/${handle}" i]:not([role="tab"])`)) return;

  const shown = textKey(text);
  for (const [key, draft] of waiting) {
    const cut = key.length === KEY_LENGTH || /https?:\/\//i.test(draft.text);
    if (cut ? !shown.startsWith(key) : shown !== key) continue;
    const created = postedAt(id);
    if (created.getTime() < draft.editedAt - CLOCK_SKEW_MS) continue;
    waiting.delete(key);
    onOwnPost?.({ draft, url: `https://x.com/${handle}/status/${id}`, postedAt: created });
    return;
  }
}
