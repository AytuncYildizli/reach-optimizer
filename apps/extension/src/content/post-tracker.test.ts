import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Draft, OwnPost } from './post-tracker';

const NOW = Date.UTC(2026, 11, 27, 12, 0, 0);
const LONG = 'We moved the backend from Kubernetes to three boring servers and nobody has been paged since. '.repeat(4);

/** The post ID X gives to a post made at this moment. */
const idAt = (ms: number) => String(BigInt(ms - 1_288_834_974_657) << 22n);

let tracker: typeof import('./post-tracker');
let linked: OwnPost[];
/** What the text boxes on the page hold. */
let open: string[];

vi.mock('./composer-detector', () => ({ openDrafts: () => open }));

/** What X shows besides the text: a preview of a page, the post with this ID, or a "Show more" button. */
interface Extras {
  preview?: string;
  quote?: string;
  cut?: boolean;
}

function card({ preview, quote }: Extras = {}): HTMLElement {
  const article = {
    querySelector: (selector: string) => (selector.includes(`/status/${quote}"`) ? {} : null),
    querySelectorAll: () => (preview === undefined ? [] : [{ textContent: preview, closest: (selector: string) => (selector === 'article' ? article : null) }]),
  };
  return article as unknown as HTMLElement;
}

function show(who: string, id: string, text: string, extras: Extras = {}): void {
  tracker.postSeen(`/${who}/status/${id}`, text, extras.cut ?? false, card(extras));
}

function draftLeft(text: string, times: Partial<Draft> = {}): void {
  tracker.draftLeftComposer({ text, score: 70, predictedReach: 0, kind: 'post', startedAt: Date.now() - 5000, editedAt: Date.now(), ...times });
}

beforeEach(async () => {
  vi.useFakeTimers({ now: NOW });
  // The page's main menu links to the profile of the signed-in account.
  open = [];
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

  it('keeps them apart when they are posted seconds after each other', () => {
    draftLeft('Sunset today', { score: 40 });
    vi.setSystemTime(NOW + 20_000);
    draftLeft('Sunset today', { score: 55 });
    show('Me_Test', idAt(NOW + 1_000), 'Sunset today');
    show('Me_Test', idAt(NOW + 21_000), 'Sunset today');

    expect(linked.map(({ draft }) => draft.score)).toEqual([40, 55]);
  });

  it('never takes a post without the link for a link draft that was thrown away', () => {
    draftLeft('Read this https://example.com/private');
    vi.setSystemTime(NOW + 3_600_000);
    show('Me_Test', idAt(NOW + 3_600_000), 'Read this');

    expect(linked).toHaveLength(0);
  });

  it('leaves out a post that was made long after the draft was closed', () => {
    draftLeft('Deleting steps did more for our churn.');
    vi.setSystemTime(NOW + 3_600_000);
    show('Me_Test', idAt(NOW + 3_600_000), 'Deleting steps did more for our churn.');

    expect(linked).toHaveLength(0);
  });

  it('waits for the last version when a post shows up before the text box is cleared', () => {
    const first = LONG + 'The client was ACME.';
    const last = LONG + 'Ask me anything.';
    draftLeft(first);
    vi.setSystemTime(NOW + 60_000);
    open = [last];
    show('Me_Test', idAt(NOW + 60_000), LONG.slice(0, 275), { cut: true });
    expect(linked).toHaveLength(0);

    open = [];
    draftLeft(last);
    show('Me_Test', idAt(NOW + 60_000), LONG.slice(0, 275), { cut: true });
    expect(linked.map(({ draft }) => draft.text)).toEqual([last]);
  });

  it('takes the last version of a cut post, also when the clock of the computer is fast', () => {
    draftLeft(LONG + 'The client was ACME.', { score: 40 });
    vi.setSystemTime(NOW + 20_000);
    draftLeft(LONG + 'Ask me anything.', { score: 70 });
    show('Me_Test', idAt(NOW - 100_000), LONG.slice(0, 275), { cut: true });

    expect(linked.map(({ draft }) => draft.score)).toEqual([70]);
  });

  it('links the first post of a thread that took an hour to write', () => {
    draftLeft('First part.');
    vi.setSystemTime(NOW + 3_600_000);
    draftLeft('Second part.', { kind: 'thread' });
    show('Me_Test', idAt(NOW + 3_600_000), 'First part.');

    expect(linked.map(({ draft }) => draft.text)).toEqual(['First part.']);
  });

  it('links the first post of a long thread, however often its other posts were edited', () => {
    draftLeft('First part.');
    for (let i = 2; i <= 75; i++) draftLeft(`Part number ${i}.`, { kind: 'thread' });
    show('Me_Test', idAt(NOW), 'First part.');

    expect(linked.map(({ draft }) => draft.text)).toEqual(['First part.']);
  });

  it('forgets the oldest of many drafts', () => {
    for (let i = 1; i <= 21; i++) draftLeft(`Draft number ${i}.`);
    for (const i of [1, 2, 21]) show('Me_Test', idAt(NOW + i), `Draft number ${i}.`);

    expect(linked.map(({ draft }) => draft.text)).toEqual(['Draft number 2.', 'Draft number 21.']);
  });

  it('links the shortest post, and one from a computer whose clock is fast', () => {
    draftLeft('gm ☀️☀️');
    show('Me_Test', idAt(NOW - 90_000), 'gm');

    expect(linked).toHaveLength(1);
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
  // draft, text of the post on the page, what else its card shows
  it.each<[string, string, string, Extras?]>([
    ['emoji are images on the page', 'Launch day ❤️ everyone 1️⃣ 🇹🇷 👩‍💻 ℹ️', 'Launch day everyone'],
    ['a link without https and www', 'Read https://www.example.com/a/long/path?x=1 today', 'Read example.com/a/long/pa… today'],
    ['a link typed with www only', 'Read www.example.com today', 'Read example.com today'],
    ['a hidden link, the page has a preview', 'Read https://example.com/report', 'Read', { preview: 'A report. From example.com' }],
    ['a hidden link with letters outside ASCII', 'Besuch https://münchen.de/rathaus', 'Besuch', { preview: 'Rathaus. From münchen.de' }],
    ['a hidden short link of YouTube', 'Watch https://youtu.be/abc?si=1', 'Watch', { preview: 'From youtube.com' }],
    ['a hidden bare domain', 'Read example.com', 'Read', { preview: 'Example. From example.com' }],
    ['a hidden link to a post, X shows that post', 'So true https://x.com/ada/status/1?s=20', 'So true', { quote: '1' }],
    ['a post that is only a link', 'https://example.com/report', '', { preview: 'A report. From example.com' }],
    ['a post that is only a bare domain', 'example.com', '', { preview: 'Example. From example.com' }],
    ['a post that starts with a link', 'https://example.com/report Full numbers are here', 'example.com/report Full numbers are here'],
    ['text right after a link in Japanese', '詳細はhttps://example.com/reportを見てください', '詳細はexample.com/reportを見てください'],
    ['a link with letters outside ASCII', 'Besuch https://münchen.de/rathaus heute', 'Besuch münchen.de/rathaus heute'],
    ['a link with an underscore', 'Try https://my_app.example.com/x now', 'Try my_app.example.com/x now'],
    ['a dot that is no link', 'We moved from Node.js to Go.', 'We moved from Node.js to Go.'],
    ['a site typed in capitals', 'Read Example.COM/Report today', 'Read example.com/Report today'],
    ['a link with a slash at the end', 'Read https://example.com/ today', 'Read example.com today'],
    ['a site with a slash and a full stop', 'We are live at https://example.com/. Tell me what breaks', 'We are live at example.com. Tell me what breaks'],
    ['a site with a slash in brackets', 'We are live (https://example.com/)', 'We are live (example.com)'],
    ['a site with a slash and a Japanese full stop', '公開しました https://example.com/。', '公開しました example.com。'],
    ['an accent written as two characters', 'Menu: https://example.com/cafe\u0301 today', 'Menu: example.com/caf\u00e9 today'],
    ['a long post that X cuts', LONG, LONG.slice(0, 275), { cut: true }],
    ['a long post that X cuts inside a link', `${LONG}https://example.com/a/long/path`, `${LONG}example.com/a/lo`, { cut: true }],
  ])('matches %s', (_name, draft, shown, extras) => {
    expect(tracker.isSameText(draft, shown, extras?.cut ?? false, card(extras))).toBe(true);
  });

  it.each<[string, string, string, Extras?]>([
    ['another ending', 'Read this carefully before you decide', 'Read this carefully'],
    ['another ending of a long post', LONG, LONG.slice(0, 200) + 'and then it broke.'],
    ['another text with the same start as a link draft', 'Read this: https://example.com/abandoned', 'Read this carefully before making a decision'],
    ['a post without the link', 'Read this https://example.com/private', 'Read this'],
    ['a quote instead of the link', 'Read this https://example.com/private', 'Read this', { quote: '1' }],
    ['another site', 'Read https://example.com/a today', 'Read example.org/a today'],
    ['another page of the same site', 'Read https://example.com/private?token=1 today', 'Read example.com/public today'],
    ['the home page of the same site', 'Read https://example.com/private today', 'Read example.com today'],
    ['a page whose address differs in case only', 'Read https://example.com/Report today', 'Read example.com/report today'],
    ['a query value without its slash', 'Open https://example.com/open?id=abc/ now', 'Open example.com/open?id=abc now'],
    ['another page behind a cut link', 'Read https://example.com/private/report today', 'Read example.com/public/rep… today'],
    ['a shorter post that is not cut', LONG, LONG.slice(0, 275)],
    ['another word after a dot', 'Node.js is dead', 'Node.js is great'],
    ['a picture without text', 'https://example.com/report', ''],
    ['a preview of another site', 'https://example.com/report', '', { preview: 'News. From example.org' }],
    ['a preview of another site below the same words', 'Read this https://example.com/private', 'Read this', { preview: 'News. From example.org' }],
    ['a preview of a site whose name ends the same', 'Read this https://example.com/private', 'Read this', { preview: 'From notexample.com' }],
    ['a preview that only mentions the name', 'Read this https://example.com/private', 'Read this', { preview: 'Example com. From example.org' }],
    ['another page before the end of a cut post', `Read https://example.com/report/private first. ${LONG}`, `Read example.com/report first. ${LONG.slice(0, 200)}`, { cut: true }],
    ['a quote of another post', 'So true https://x.com/ada/status/1', 'So true', { quote: '11' }],
  ])('does not match %s', (_name, draft, shown, extras) => {
    expect(tracker.isSameText(draft, shown, extras?.cut ?? false, card(extras))).toBe(false);
  });

  it('stays fast on the longest post without a space', () => {
    const started = performance.now();
    for (const text of ['a'.repeat(25_000), 'a.'.repeat(12_500)]) tracker.isSameText(text, 'b', false, card());
    expect(performance.now() - started).toBeLessThan(200);
  });
});
