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
  /** An answer to a post, also to one of the author's own. */
  isReply: boolean;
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
// Deleting a draft letter by letter leaves one letter, which is no post.
const MIN_LETTERS = 2;
// X cuts posts in the timeline, but never this short.
const MIN_CUT_LETTERS = 100;
// The post time comes from X's clock and the draft time from this computer's.
const CLOCK_SKEW_MS = 5 * 60_000;
// Post IDs hold their creation time: milliseconds since this moment, above 22 low bits.
const POST_ID_EPOCH_MS = 1_288_834_974_657;

/** Drafts that may have been posted, oldest first, and when they left the composer. */
let waiting: Array<{ draft: Draft; leftAt: number }> = [];
const linkedIds = new Set<string>();
/** When each post was first on this page, by ID. */
const firstSeen = new Map<string, number>();
let onOwnPost: ((post: OwnPost) => void) | null = null;

export function setupPostTracker(callback: (post: OwnPost) => void): void {
  onOwnPost = callback;
}

const SCHEME = /https?:\/\//gi;
// X links an address with https, with www, or with neither. Its path ends at a
// space, or at text in a script that puts no space after an address.
const LINK =
  /(?:www\.)?((?:[a-z0-9_-]{1,63}\.)+[a-z]{2,63})(?::\d+)?(?:[/?#][^\s\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Hangul}]*)?/giu;
// Emoji that are also letters, digits or marks: "1️⃣", "ℹ️" and the marks after "❤️".
const EMOJI_PARTS = /[\d#*]\uFE0F?\u20E3|\p{Extended_Pictographic}|\p{Variation_Selector}/gu;

/**
 * The part of a text that a draft and its post share. X draws emoji as images,
 * changes spaces, drops "https://" and "www.", and cuts long addresses, so what
 * is left is the letters and digits, with each link as its host.
 */
function comparable(text: string): string {
  return text
    .normalize('NFC')
    .replace(EMOJI_PARTS, '')
    .replace(SCHEME, ' ')
    .replace(LINK, ' $1 ')
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, '')
    .toLowerCase();
}

/**
 * The text of what a card shows below a post in place of a link at its end: a
 * preview of the page, or the post that the link leads to. Undefined without one.
 */
function shownInstead(card: HTMLElement, host: string): string | undefined {
  const isPost = /^(?:x|twitter)\.com$/i.test(host);
  const parts = [...card.querySelectorAll(isPost ? 'article, div[role="link"]' : 'a[href^="https://t.co/"]')]
    // The links in the text itself are inside the element that names its language.
    .filter((part) => !part.closest('div[lang]'));
  return parts.length > 0 ? parts.map((part) => part.textContent).join(' ') : undefined;
}

/** Whether the post that `card` shows with `shownText` is this draft. */
export function isSameText(draft: string, shownText: string, card: HTMLElement): boolean {
  const whole = comparable(draft);
  const shown = comparable(shownText);
  if (shown === whole) return true;
  if (shown.length >= MIN_CUT_LETTERS && whole.startsWith(shown)) return true;

  const plain = draft.replace(SCHEME, ' ');
  const link = [...plain.matchAll(LINK)].at(-1);
  if (!link || comparable(plain.slice(link.index + link[0].length))) return false;
  const host = comparable(link[1]!);
  if (shown + host !== whole) return false;
  // Never take a post without the link for this draft: the author may have
  // thrown the draft away because of that link.
  const instead = shownInstead(card, link[1]!);
  // Without any text left, the preview also has to name the site.
  return instead !== undefined && (shown !== '' || comparable(instead).includes(host));
}

/** Call when a draft leaves the composer: posted, closed or deleted. */
export function draftLeftComposer(draft: Draft): void {
  if (comparable(draft.text).length < MIN_LETTERS) return;
  waiting = [...waiting, { draft, leftAt: Date.now() }].slice(-MAX_WAITING);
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
  if (waiting.length === 0 || linkedIds.has(id)) return;
  // The main menu links to the profile of the account that is signed in.
  if (!document.querySelector(`nav a[href="/${handle}" i]:not([role="tab"])`)) return;

  const created = postedAt(id);
  const distance = (leftAt: number) => Math.abs(created.getTime() - leftAt);
  // A post is made when its draft leaves the composer, so of several drafts with
  // the same text the one that left closest to that moment is the post.
  const [match] = waiting
    .filter(
      ({ draft }) =>
        firstSeen.get(id)! >= draft.startedAt &&
        created.getTime() >= draft.editedAt - CLOCK_SKEW_MS &&
        isSameText(draft.text, text, card),
    )
    .sort((a, b) => distance(a.leftAt) - distance(b.leftAt));
  if (!match) return;
  waiting = waiting.filter((other) => other !== match);
  linkedIds.add(id);
  onOwnPost?.({ draft: match.draft, url: `https://x.com/${handle}/status/${id}`, postedAt: created });
}
