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

/** Drafts that may have been posted, oldest first. */
let waiting: Draft[] = [];
const linkedIds = new Set<string>();
/** When each post was first on this page, by ID. */
const firstSeen = new Map<string, number>();
let onOwnPost: ((post: OwnPost) => void) | null = null;

export function setupPostTracker(callback: (post: OwnPost) => void): void {
  onOwnPost = callback;
}

// X links an address with https, with www, or with neither. Its path ends at a
// space, or at text in a script that puts no space after an address.
const LINK =
  /(?:https?:\/\/)?(?:www\.)?((?:[a-z0-9-]{1,63}\.)+[a-z]{2,63})(?::\d+)?(?:[/?#][^\s\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Hangul}]*)?/giu;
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
    .replace(LINK, ' $1 ')
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, '')
    .toLowerCase();
}

/** Whether a post that shows `shownText`, on a card with `cardText`, is this draft. */
export function isSameText(draft: string, shownText: string, cardText: string): boolean {
  const whole = comparable(draft);
  const shown = comparable(shownText);
  if (shown === whole) return true;
  if (whole.length >= COMPARED_LETTERS && shown.startsWith(whole.slice(0, COMPARED_LETTERS))) return true;
  // X hides a link at the end when it shows a preview of the page.
  const link = [...draft.matchAll(LINK)].at(-1);
  if (!link || comparable(draft.slice(link.index + link[0].length))) return false;
  const host = comparable(link[1]!);
  // Without any text left, the preview has to name the site.
  return shown + host === whole && (shown !== '' || comparable(cardText).includes(host));
}

/** Call when a draft leaves the composer: posted, closed or deleted. */
export function draftLeftComposer(draft: Draft): void {
  if (comparable(draft.text).length < MIN_LETTERS) return;
  waiting = [...waiting, draft].slice(-MAX_WAITING);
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
  // The newest draft from before the post. An older one with the same text is a
  // post of its own, or an earlier version that no other post can match.
  const draft = waiting
    .filter(
      ({ startedAt, editedAt, text: draftText }) =>
        firstSeen.get(id)! >= startedAt &&
        created.getTime() >= editedAt - CLOCK_SKEW_MS &&
        isSameText(draftText, text, card.textContent ?? ''),
    )
    .at(-1);
  if (!draft) return;
  waiting = waiting.filter((other) => other !== draft);
  linkedIds.add(id);
  onOwnPost?.({ draft, url: `https://x.com/${handle}/status/${id}`, postedAt: created });
}
