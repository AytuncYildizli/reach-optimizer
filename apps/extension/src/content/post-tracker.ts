/**
 * PostTracker: links a scored draft to the post it became.
 *
 * A draft counts as posted only when the post itself shows up on the page:
 * written by the signed-in X account, after the draft, with the draft's text.
 * The page address is never used. On the home page it has no post ID, and on
 * another post's page it holds the ID of the post being replied to.
 */

import type { DraftKind } from './composer-detector';

export interface Draft {
  text: string;
  score: number;
  predictedReach: number;
  kind: DraftKind;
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
// The post time comes from X's clock and the draft time from this computer's.
const CLOCK_SKEW_MS = 5 * 60_000;
// A post is made when its draft leaves the composer, or later while a video
// uploads. One that is scheduled for another time is not linked.
const MAX_DELAY_MS = 15 * 60_000;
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
  /(?:www\.)?((?:[\p{sc=Latin}0-9_-]{1,63}\.){1,10}[a-z]{2,63})((?::\d+)?(?:[/?#][^\s\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Hangul}]*)?)/giu;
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

/** The addresses in a text, without "https://", "www." and a slash at the end. */
function addresses(text: string): string[] {
  return [...text.replace(SCHEME, ' ').matchAll(LINK)].map(([, host, path]) => (host!.toLowerCase() + path!).replace(/\/$/, ''));
}

/** Whether the addresses that a post shows are the ones in the draft. X cuts a long one and ends it with "…". */
function sameAddresses(draft: string, shownText: string, isCut: boolean): boolean {
  const typed = addresses(draft);
  return addresses(shownText).every((shown, i, all) => {
    const [start, rest] = shown.split('…');
    const isWhole = rest === undefined && !(isCut && i === all.length - 1);
    return isWhole ? typed[i] === shown : !!typed[i]?.startsWith(start!);
  });
}

/**
 * Whether the post that `card` shows with `shownText` is this draft.
 *
 * When in doubt it is not: the author may have thrown the draft away, and the
 * text of a linked draft goes to the server.
 */
export function isSameText(draft: string, shownText: string, card: HTMLElement): boolean {
  const whole = comparable(draft);
  const shown = comparable(shownText);
  // X cuts a long post in the timeline and adds a button.
  const isCut = card.querySelector('div[lang] button, [data-testid="tweet-text-show-more-link"]') !== null;
  if (!sameAddresses(draft, shownText, isCut)) return false;
  if (shown === whole || (isCut && shown !== '' && whole.startsWith(shown))) return true;

  // X hides a link at the end when it shows the page or the post it leads to.
  const plain = draft.replace(SCHEME, ' ');
  const link = [...plain.matchAll(LINK)].at(-1);
  if (!link || comparable(plain.slice(link.index + link[0].length))) return false;
  const host = comparable(link[1]!);
  if (shown + host !== whole) return false;
  const instead = shownInstead(card, link[1]!);
  // Behind a short link is another site, so with text left any preview will do.
  // Without text it has to name the site of the link.
  return instead !== undefined && (shown !== '' || comparable(instead).includes(host));
}

/** Call when a draft leaves the composer: posted, closed or deleted. */
export function draftLeftComposer(draft: Draft): void {
  const leftAt = Date.now();
  // A thread is posted when its last text box is left. Until then its first post was still open.
  const first = draft.kind === 'thread' ? [...waiting].reverse().find((other) => other.draft.kind !== 'thread') : undefined;
  if (first) first.leftAt = leftAt;
  if (comparable(draft.text).length < MIN_LETTERS) return;
  waiting = [...waiting, { draft, leftAt }].slice(-MAX_WAITING);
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
  // Of several drafts with the same text, the one that left the composer
  // closest to the time of the post.
  const [match] = waiting
    .filter(
      ({ draft, leftAt }) =>
        firstSeen.get(id)! >= draft.startedAt &&
        created.getTime() >= draft.editedAt - CLOCK_SKEW_MS &&
        created.getTime() <= leftAt + MAX_DELAY_MS &&
        isSameText(draft.text, text, card),
    )
    .sort((a, b) => distance(a.leftAt) - distance(b.leftAt));
  if (!match) return;
  waiting = waiting.filter((other) => other !== match);
  linkedIds.add(id);
  onOwnPost?.({ draft: match.draft, url: `https://x.com/${handle}/status/${id}`, postedAt: created });
}
