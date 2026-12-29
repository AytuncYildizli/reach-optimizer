import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { importAnalyticsCsv, parseCount } from './analytics-csv';

const fixture = readFileSync(new URL('./fixtures/account_analytics_content.csv', import.meta.url), 'utf8');
const NOW = new Date('2026-12-01T00:00:00Z');

function posts(csv: string) {
  const result = importAnalyticsCsv(csv, NOW);
  if (!result.ok) throw new Error(result.problem);
  return result.posts;
}

describe('importAnalyticsCsv', () => {
  it("reads X's content export", () => {
    const result = importAnalyticsCsv(fixture, NOW);
    expect(result).toMatchObject({ ok: true, replies: 1, skipped: 1 });
    const all = posts(fixture);
    expect(all).toHaveLength(120);
    // The exact time comes from the ID; the Date column has only the day.
    expect(all.at(-1)).toMatchObject({
      text: 'Week 0: what would you change about the build pipeline?',
      createdAt: '2026-06-01T18:20:00.000Z',
      impressions: 4000, likes: 160, bookmarks: 40, replies: 40, retweets: 20,
      measuredAt: NOW.toISOString(),
    });
    expect(all.at(-2)!.text).toBe('Week 1, notes on our onboarding flow.\nShipped the "quiet" version today.');
  });

  it('reads the older Tweet Activity export', () => {
    const csv = 'Tweet id,Tweet permalink,Tweet text,time,impressions,engagements,engagement rate,retweets,replies,likes,user profile clicks,promoted impressions\r\n'
      + '1700000000000000000,https://twitter.com/me/status/1700000000000000000,Hello there,2023-09-08 11:08 +0000,"1,250",30,0.024,3,2,20,1,-';
    expect(posts(csv)[0]).toMatchObject({ id: '1700000000000000000', impressions: 1250, retweets: 3, replies: 2, likes: 20 });
  });

  it('accepts other spellings, semicolons and a byte order mark', () => {
    const csv = '\uFEFFContent;VIEWS;Like_Count;created-at\nA post made by hand;1.500;12;2026-10-01T10:00:00Z';
    expect(posts(csv)[0]).toMatchObject({ impressions: 1500, likes: 12, createdAt: '2026-10-01T10:00:00.000Z' });
  });

  it('reads dotted dates day first', () => {
    const csv = 'metin;gösterim;tarih\nOne;5;12.05.2026\nTwo;5;25.05.2026 14:30\nThree;5;31.02.2026';
    expect(posts(csv).map((post) => (post.undated ? null : post.createdAt)))
      .toEqual(['2026-05-12T00:00:00.000Z', '2026-05-25T14:30:00.000Z', null]);
  });

  it('takes the ID from the link when a spreadsheet damaged it', () => {
    const csv = 'Post id,Post text,Post Link,Impressions\n1.7E+18,Some post,https://x.com/me/status/1700000000000000000,10';
    expect(posts(csv)[0]!.id).toBe('1700000000000000000');
  });

  it('gives the same row without an ID the same key', () => {
    const csv = 'text,views\nSame post,10';
    expect(posts(csv)[0]).toMatchObject({ id: posts(csv)[0]!.id, undated: true });
  });

  it('skips rows without views instead of counting them as zero', () => {
    expect(importAnalyticsCsv('text,views\nOne post,\nAnother post,5', NOW)).toMatchObject({ ok: true, skipped: 1 });
  });

  it.each([
    ['', 'empty'],
    ['Date,Impressions,Likes\n2026-10-01,100,2', 'no_text_column'],
    ['Post text,Likes\nHello,2', 'no_impressions_column'],
    ['Post text,Impressions\n@you thanks,20', 'no_rows'],
  ])('explains why %j cannot be used', (csv, problem) => {
    expect(importAnalyticsCsv(csv, NOW)).toEqual({ ok: false, problem });
  });
});

it.each([['1,200', 1200], ['1.2K', 1200], ['3m', 3000000], ['0', 0], ['-4', null], ['n/a', null], ['', null]])('parseCount(%j)', (raw, n) => {
  expect(parseCount(raw)).toBe(n);
});
