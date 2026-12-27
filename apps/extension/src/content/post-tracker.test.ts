import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Draft, OwnPost } from './post-tracker';

const NOW = Date.UTC(2026, 11, 27, 12, 0, 0);
const LONG = 'We moved the backend from Kubernetes to three boring servers and nobody has been paged since. '.repeat(4);

/** The post ID X gives to a post made at this moment. */
const idAt = (ms: number) => String(BigInt(ms - 1_288_834_974_657) << 22n);

let tracker: typeof import('./post-tracker');
let linked: OwnPost[];

/** A card as it appears on the page. `rest` is everything on it besides the text. */
function show(who: string, id: string, text: string, rest = ''): void {
  tracker.postSeen(`/${who}/status/${id}`, text, { textContent: text + rest } as HTMLElement);
}

function draftLeft(text: string, times: Partial<Draft> = {}): void {
  tracker.draftLeftComposer({ text, score: 70, predictedReach: 0, startedAt: Date.now() - 5000, editedAt: Date.now(), ...times });
}

beforeEach(async () => {
  vi.useFakeTimers({ now: NOW });
  // The page's main menu links to the profile of the signed-in account.
  vi.stubGlobal('document', { querySelector: (selector: string) => (selector.includes('"/Me_Test"') ? {} : null) });
  vi.resetModules();
  tracker = await import('./post-tracker');
  linked = [];
  tracker.setupPostTracker((post) => linked.push(post));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('postSeen', () => {
  it('links a draft to the own post with its text', () => {
    draftLeft('Deleting steps did more for our churn than any new feature.');
    show('Me_Test', idAt(NOW), 'Deleting steps did more for our churn than any new feature.');

    expect(linked).toHaveLength(1);
    expect(linked[0]!.url).toBe(`https://x.com/Me_Test/status/${idAt(NOW)}`);
    expect(linked[0]!.postedAt.getTime()).toBe(NOW);
  });

  it('links a post once, however often it is on the page', () => {
    draftLeft('Deleting steps did more for our churn.');
    show('Me_Test', idAt(NOW), 'Deleting steps did more for our churn.');
    draftLeft('Deleting steps did more for our churn.');
    show('Me_Test', idAt(NOW), 'Deleting steps did more for our churn.');

    expect(linked).toHaveLength(1);
  });

  it('ignores posts of other accounts, and own posts from before the draft', () => {
    const text = 'Deleting steps did more for our churn.';
    show('Me_Test', idAt(NOW - 30_000), text); // already here when the draft starts
    vi.setSystemTime(NOW + 10_000);
    draftLeft(text);
    show('other', idAt(NOW + 10_000), text);
    show('Me_Test', idAt(NOW - 30_000), text);
    show('Me_Test', idAt(NOW - 3_600_000), text);

    expect(linked).toHaveLength(0);
  });

  it('keeps two posts with the same caption apart, in whatever order they appear', () => {
    draftLeft('Sunset today', { score: 40 });
    vi.setSystemTime(NOW + 300_000);
    draftLeft('Sunset today', { score: 55 });
    show('Me_Test', idAt(NOW + 300_000), 'Sunset today');
    show('Me_Test', idAt(NOW), 'Sunset today');

    expect(linked.map(({ draft, postedAt }) => [draft.score, postedAt.getTime()])).toEqual([
      [55, NOW + 300_000],
      [40, NOW],
    ]);
  });

  it('takes the last version of a draft that was closed and opened again', () => {
    draftLeft('Sunset today', { score: 40 });
    vi.setSystemTime(NOW + 20_000);
    draftLeft('Sunset today', { score: 55 });
    show('Me_Test', idAt(NOW + 20_000), 'Sunset today');

    expect(linked.map(({ draft }) => draft.score)).toEqual([55]);
  });
});

describe('isSameText', () => {
  // draft, text of the post on the page, the rest of its card
  it.each([
    ['emoji are images on the page', 'Launch day ❤️ everyone 1️⃣ 🇹🇷 👩‍💻 ℹ️', 'Launch day everyone', ''],
    ['a link without https and www', 'Read https://www.example.com/a/long/path?x=1 today', 'Read example.com/a/long/pa… today', ''],
    ['a link typed with www only', 'Read www.example.com today', 'Read example.com today', ''],
    ['a hidden link, the page has a preview', 'Read https://example.com/report', 'Read', 'A report. From example.com'],
    ['a hidden bare domain', 'Read example.com', 'Read', 'Example. From example.com'],
    ['a post that is only a link', 'https://example.com/report', '', 'A report. From example.com'],
    ['a post that is only a bare domain', 'example.com', '', 'Example. From example.com'],
    ['a post that starts with a link', 'https://example.com/report Full numbers are here', 'example.com/report Full numbers are here', ''],
    ['text right after a link in Japanese', '詳細はhttps://example.com/reportを見てください', '詳細はexample.com/reportを見てください', ''],
    ['a dot that is no link', 'We moved from Node.js to Go.', 'We moved from Node.js to Go.', ''],
    ['a long post that X cuts', LONG, LONG.slice(0, 275) + '…', ''],
  ])('matches %s', (_name, draft, shown, rest) => {
    expect(tracker.isSameText(draft, shown, shown + rest)).toBe(true);
  });

  it.each([
    ['another ending', 'Read this carefully before you decide', 'Read this carefully', ''],
    ['another text with the same start as a link draft', 'Read this: https://example.com/abandoned', 'Read this carefully before making a decision', ''],
    ['another site', 'Read https://example.com/a today', 'Read example.org/a today', ''],
    ['another word after a dot', 'Node.js is dead', 'Node.js is great', ''],
    ['a picture without text', 'https://example.com/report', '', 'Image'],
  ])('does not match %s', (_name, draft, shown, rest) => {
    expect(tracker.isSameText(draft, shown, shown + rest)).toBe(false);
  });

  it('stays fast on the longest post without a space', () => {
    const started = performance.now();
    tracker.isSameText('a'.repeat(25_000), 'b', 'b');
    expect(performance.now() - started).toBeLessThan(200);
  });
});
