/**
 * PostTracker: links a scored draft to the post it became.
 *
 * A draft counts as posted only when the post itself shows up on the page:
 * written by the signed-in X account, after the draft, with the draft's text.
 * The page address is never used. On the home page it has no post ID, and on
 * another post's page it holds the ID of the post being replied to.
 */

import { openDrafts, type DraftKind } from './composer-detector';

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
// space, before punctuation that closes a sentence or a bracket, or at text in
// a script that puts no space after an address.
const LINK =
  /(?:www\.)?((?:[\p{sc=Latin}0-9_-]{1,63}\.){1,10}[a-z]{2,63})((?::\d+)?(?:[/?#](?:[^\s\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Hangul}]*(?:[^\s\p{P}\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Hangul}]|[-_#%&@*/…]))?)?)/giu;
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

interface Address {
  host: string;
  /** Host and path, without a slash at the end. One at the end of a query counts. */
  whole: string;
  /** Whether the text ends with this address. */
  isAtEnd: boolean;
}

/** The addresses in a text, without "https://" and "www.". Only the host ignores upper and lower case. */
function addresses(text: string): Address[] {
  const plain = text.normalize('NFC').replace(SCHEME, ' ').trim();
  return [...plain.matchAll(LINK)].map(({ 0: match, 1: name, 2: path, index }) => {
    const host = name!.toLowerCase();
    return { host, whole: (host + path!).replace(/^([^?#]*)\/$/, '$1'), isAtEnd: index + match.length === plain.length };
  });
}

/** Whether the addresses that a post shows are the ones in the draft. */
function sameAddresses(draft: string, shownText: string, isCut: boolean): boolean {
  const typed = addresses(draft);
  return addresses(shownText).every(({ whole, isAtEnd }, i) => {
    // X shortens a long address with "…", and the end of a cut text can be inside an address.
    const [start, rest] = whole.split('…');
    const isPart = rest !== undefined || (isCut && isAtEnd);
    return isPart ? !!typed[i]?.whole.startsWith(start!) : typed[i]?.whole === whole;
  });
}

/**
 * Whether a card shows where a link at the end of a post leads: the quoted post
 * itself, or a preview that names the site. A short link shows another site, so
 * its post is not linked.
 */
function showsTarget(card: HTMLElement, host: string, path: string): boolean {
  const postId = /^(?:x|twitter)\.com$/i.test(host) && path.match(/\/status\/(\d+)/)?.[1];
  if (postId) return card.querySelector(`[data-href$="/status/${postId}"]`) !== null;
  // The short links of YouTube's own Share button are the exception.
  const site = host.toLowerCase().replace(/^youtu\.be$/, 'youtube.com');
  return [...card.querySelectorAll('a[href^="https://t.co/"]')].some(
    (part) =>
      // Not a preview inside a quoted post, and not a link in the text, whose element names its language.
      part.closest('article') === card &&
      !part.closest('div[lang]') &&
      addresses(part.textContent ?? '').some((address) => address.host === site),
  );
}

/**
 * Whether the post that `card` shows with `shownText` is this draft. `isCut`
 * says that X cut the text and added a "Show more" button.
 *
 * When in doubt it is not: the author may have thrown the draft away, and the
 * text of a linked draft goes to the server.
 */
export function isSameText(draft: string, shownText: string, isCut: boolean, card: HTMLElement): boolean {
  const whole = comparable(draft);
  const shown = comparable(shownText);
  if (!sameAddresses(draft, shownText, isCut)) return false;
  if (shown === whole || (isCut && shown !== '' && whole.startsWith(shown))) return true;

  // X hides a link at the end when it shows the page or the post it leads to.
  const plain = draft.replace(SCHEME, ' ');
  const link = [...plain.matchAll(LINK)].at(-1);
  if (!link || comparable(plain.slice(link.index + link[0].length))) return false;
  return shown + comparable(link[1]!) === whole && showsTarget(card, link[1]!, link[2]!);
}

/** Call when a draft leaves the composer: posted, closed or deleted. */
export function draftLeftComposer(draft: Draft): void {
  const leftAt = Date.now();
  // A thread is posted when its last text box is left. Until then its first post was still open.
  const first = draft.kind === 'thread' ? [...waiting].reverse().find((other) => other.draft.kind !== 'thread') : undefined;
  if (first) first.leftAt = leftAt;
  if (comparable(draft.text).length < MIN_LETTERS) return;
  waiting = [...waiting, { draft, leftAt }];
  if (waiting.length <= MAX_WAITING) return;
  // Only the first post of a thread counts, so its other posts make room before anything else.
  const part = waiting.findIndex((other) => other.draft.kind === 'thread');
  waiting.splice(Math.max(part, 0), 1);
}

function postedAt(id: string): Date {
  return new Date(Number(BigInt(id) >> 22n) + POST_ID_EPOCH_MS);
}

/** Call for every post on the page. `href` is the post's own link, `card` its article. */
export function postSeen(href: string | null | undefined, text: string, isCut: boolean, card: HTMLElement): void {
  if (!href) return;
  const [, handle, id] = href.match(/^(?:https:\/\/(?:x|twitter)\.com)?\/(\w+)\/status\/(\d+)/) ?? [];
  if (!handle || !id) return;
  if (!firstSeen.has(id)) firstSeen.set(id, Date.now());
  if (waiting.length === 0 || linkedIds.has(id)) return;
  // The main menu links to the profile of the account that is signed in.
  if (!document.querySelector(`nav a[href="/${handle}" i]:not([role="tab"])`)) return;
  // X can show a post before it clears the text box. Until then only older versions of the draft are here.
  if (openDrafts().some((draft) => isSameText(draft, text, isCut, card))) return;

  const created = postedAt(id);
  const matches = waiting.filter(
    ({ draft, leftAt }) =>
      firstSeen.get(id)! >= draft.startedAt &&
      created.getTime() >= draft.editedAt - CLOCK_SKEW_MS &&
      created.getTime() <= leftAt + MAX_DELAY_MS &&
      isSameText(draft.text, text, isCut, card),
  );
  // Drafts with different texts fit only a post that X cut. They are versions of
  // one draft, and the last one was posted. Of drafts with the same text, it is
  // the one that left the composer closest to the time of the post.
  const distance = (leftAt: number) => Math.abs(created.getTime() - leftAt);
  const [match] = matches
    .filter(({ draft }) => draft.text === matches.at(-1)!.draft.text)
    .sort((a, b) => distance(a.leftAt) - distance(b.leftAt));
  if (!match) return;
  waiting = waiting.filter((other) => other !== match);
  linkedIds.add(id);
  onOwnPost?.({ draft: match.draft, url: `https://x.com/${handle}/status/${id}`, postedAt: created });
}
