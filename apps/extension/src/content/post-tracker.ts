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
  /** When the empty composer got its first text, and the last edit (ms). */
  startedAt: number;
  editedAt: number;
}

export interface OwnPost {
  draft: Draft;
  url: string;
  postedAt: Date;
}

const MAX_WAITING = 20;
const MIN_LETTERS = 5;
// X cuts long posts in the timeline, so only the start is compared.
const COMPARED_LETTERS = 100;
// The post time comes from X's clock and the draft time from this computer's.
const CLOCK_SKEW_MS = 60_000;
// Post IDs hold their creation time: milliseconds since this moment, above 22 low bits.
const POST_ID_EPOCH_MS = 1_288_834_974_657;

/** Drafts that may have been posted, oldest first, by text. */
const waiting = new Map<string, Draft>();
const linkedIds = new Set<string>();
/** When each post was first on this page, by ID. */
const firstSeen = new Map<string, number>();
let onOwnPost: ((post: OwnPost) => void) | null = null;

export function setupPostTracker(callback: (post: OwnPost) => void): void {
  onOwnPost = callback;
}

/** X draws emoji as images and changes spaces, so only letters and digits are compared. */
function letters(text: string): string {
  return text.normalize('NFC').replace(/[^\p{L}\p{M}\p{N}]+/gu, '');
}

// With https, with www, or a bare domain with a path.
const LINK = /(?:https?:\/\/(?:www\.)?|\bwww\.)([^\s/?#]+)|((?:[\p{L}\p{N}-]+\.)+\p{L}{2,})(?=\/\S)/iu;

function isSameText(draft: string, shownText: string, card: HTMLElement): boolean {
  const shown = letters(shownText.replace(/https?:\/\/|\bwww\./gi, ''));
  const link = draft.match(LINK);
  const start = letters(link ? draft.slice(0, link.index) : draft);
  if (start.length >= COMPARED_LETTERS) return shown.startsWith(start.slice(0, COMPARED_LETTERS));
  if (!link) return shown === start;
  const host = letters(link[1] ?? link[2]!);
  // X shortens a link after its host, and hides the last one when it shows a card.
  if (shown.startsWith(start + host)) return true;
  // A post that is only a link has no text at all, so look for the host in the card.
  return shown === start && (start !== '' || letters(card.textContent ?? '').includes(host));
}

/** Call when a draft leaves the composer: posted, closed or deleted. */
export function draftLeftComposer(draft: Draft): void {
  if (letters(draft.text).length < MIN_LETTERS) return;
  waiting.delete(draft.text);
  waiting.set(draft.text, draft);
  if (waiting.size > MAX_WAITING) waiting.delete(waiting.keys().next().value!);
}

function postedAt(id: string): Date {
  return new Date(Number(BigInt(id) >> 22n) + POST_ID_EPOCH_MS);
}

/** Call for every post on the page. `href` is the post's own link, `card` its element. */
export function postSeen(href: string | null | undefined, text: string, card: HTMLElement): void {
  if (!href) return;
  const [, handle, id] = href.match(/^(?:https:\/\/(?:x|twitter)\.com)?\/(\w+)\/status\/(\d+)/) ?? [];
  if (!handle || !id) return;
  if (!firstSeen.has(id)) firstSeen.set(id, Date.now());
  if (waiting.size === 0 || linkedIds.has(id)) return;
  // The main menu links to the profile of the account that is signed in.
  if (!document.querySelector(`nav a[href="/${handle}" i]:not([role="tab"])`)) return;

  const created = postedAt(id);
  const matches = [...waiting.values()].filter(
    (draft) =>
      firstSeen.get(id)! >= draft.startedAt &&
      created.getTime() >= draft.editedAt - CLOCK_SKEW_MS &&
      isSameText(draft.text, text, card),
  );
  const draft = matches.at(-1);
  if (!draft) return;
  // Older drafts with the same text were earlier versions of this post.
  for (const match of matches) waiting.delete(match.text);
  linkedIds.add(id);
  onOwnPost?.({ draft, url: `https://x.com/${handle}/status/${id}`, postedAt: created });
}
