import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type ChangeListener = (changes: Record<string, { newValue?: unknown }>, area: string) => void;

/** The chrome.storage.local that every tab of one browser shares. */
function shareStorage() {
  const data: Record<string, unknown> = {};
  const listeners: ChangeListener[] = [];
  let readsMayFinish: Promise<void> = Promise.resolve();
  let changesLag = false;
  // Node 22 has no Web Locks. This one runs callbacks in turn, like the browser's.
  let queue: Promise<unknown> = Promise.resolve();
  vi.stubGlobal('navigator', {
    locks: {
      request: (_name: string, run: () => Promise<unknown>) => (queue = queue.then(run, run)),
    },
  });
  vi.stubGlobal('chrome', {
    storage: {
      local: {
        get: async (key: string) => {
          const found = key in data ? { [key]: data[key] } : {};
          await readsMayFinish;
          return found;
        },
        set: async (items: Record<string, unknown>) => {
          Object.assign(data, items);
          const changes = Object.fromEntries(Object.entries(items).map(([key, newValue]) => [key, { newValue }]));
          const tell = () => { for (const listener of listeners) listener(changes, 'local'); };
          if (changesLag) setTimeout(tell, 0);
          else tell();
        },
      },
      onChanged: { addListener: (listener: ChangeListener) => listeners.push(listener) },
    },
  });
  return {
    data,
    /** Delivers change events later, as the browser does between tabs. */
    delayChanges(): void {
      changesLag = true;
    },
    /** Reads started from now on finish only when the returned function is called. */
    holdReads(): () => void {
      let release = () => {};
      readsMayFinish = new Promise((resolve) => (release = resolve));
      return release;
    },
    /** Tells every tab about a change in some storage area, as the browser does. */
    report(area: string, key: string, newValue: unknown): void {
      for (const listener of listeners) listener({ [key]: { newValue } }, area);
    },
  };
}

/** Each tab runs its own copy of the content script, so each gets its own module state. */
async function openTab() {
  vi.resetModules();
  const tab = await import('./posts-today');
  await tab.primePostsToday();
  return tab;
}

describe('posts today', () => {
  let storage: ReturnType<typeof shareStorage>;

  beforeEach(() => {
    storage = shareStorage();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('counts the posts made in one tab', async () => {
    const tab = await openTab();

    await tab.incrementPostsToday();
    expect(await tab.incrementPostsToday()).toBe(2);

    expect(tab.getPostsToday()).toBe(2);
    expect((await openTab()).getPostsToday()).toBe(2);
  });

  it('adds up the posts made in two open tabs', async () => {
    const first = await openTab();
    const second = await openTab();

    for (let post = 0; post < 6; post++) await first.incrementPostsToday();

    expect(await second.incrementPostsToday()).toBe(7);
    expect(Object.values(storage.data)).toEqual([7]);
  });

  it('counts both posts when two tabs post at the same instant', async () => {
    const first = await openTab();
    const second = await openTab();

    storage.delayChanges();

    await Promise.all([first.incrementPostsToday(), second.incrementPostsToday()]);
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(Object.values(storage.data)).toEqual([2]);
    expect(first.getPostsToday()).toBe(2);
    expect(second.getPostsToday()).toBe(2);
  });

  it('still counts where Web Locks are missing', async () => {
    vi.stubGlobal('navigator', {});
    const tab = await openTab();

    await Promise.all([tab.incrementPostsToday(), tab.incrementPostsToday()]);
    expect(Object.values(storage.data)).toEqual([2]);
  });

  it('shows a tab the posts made in another tab', async () => {
    const first = await openTab();
    const second = await openTab();

    await second.incrementPostsToday();

    expect(first.getPostsToday()).toBe(1);
  });

  it('keeps a post another tab makes while this tab is still loading its count', async () => {
    const first = await openTab();
    const finishReads = storage.holdReads();
    vi.resetModules();
    const second = await import('./posts-today');
    const loading = second.primePostsToday();

    storage.holdReads()();
    await first.incrementPostsToday();
    finishReads();
    await loading;

    expect(second.getPostsToday()).toBe(1);
    expect(await second.incrementPostsToday()).toBe(2);
  });

  it('never lowers a tab\'s count, and ignores other storage areas', async () => {
    const tab = await openTab();
    for (let post = 0; post < 3; post++) await tab.incrementPostsToday();
    const [key] = Object.keys(storage.data);

    storage.report('local', key, 1);
    storage.report('sync', key, 9);

    expect(tab.getPostsToday()).toBe(3);
  });

  it('starts again from zero on a new UTC day', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-24T23:00:00Z') });
    const tab = await openTab();
    for (let post = 0; post < 3; post++) await tab.incrementPostsToday();

    vi.setSystemTime(new Date('2026-12-25T00:30:00Z'));

    expect(tab.getPostsToday()).toBe(0);
    expect(await tab.incrementPostsToday()).toBe(1);
    expect(storage.data).toEqual({ 'reachos:postsToday:2026-12-24': 3, 'reachos:postsToday:2026-12-25': 1 });
  });

  it('counts a post as the first of its day when the tab was open since the day before', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-24T23:00:00Z') });
    const tab = await openTab();
    for (let post = 0; post < 3; post++) await tab.incrementPostsToday();

    vi.setSystemTime(new Date('2026-12-25T00:30:00Z'));

    expect(await tab.incrementPostsToday()).toBe(1);
  });
});
