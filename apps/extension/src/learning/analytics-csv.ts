import type { HistoryPost } from '@reach/rules-engine';

/** One of the user's posts, as kept on this device. */
export interface LocalPost extends HistoryPost {
  /** When these numbers were imported or typed in. */
  measuredAt: string;
  /** Typed in without a date: counts for learned weights, not for the forecast. */
  undated?: boolean;
}

export type ImportProblem = 'empty' | 'no_text_column' | 'no_impressions_column' | 'no_rows';

export type CsvImport =
  | { ok: true; posts: LocalPost[]; replies: number; skipped: number }
  | { ok: false; problem: ImportProblem };

const MAX_TEXT = 5000;

const COLUMNS = {
  id: ['postid', 'tweetid', 'id', 'idstr', 'statusid'],
  link: ['postlink', 'tweetpermalink', 'postpermalink', 'permalink', 'link', 'url', 'posturl', 'tweeturl', 'tweetlink'],
  date: ['date', 'time', 'createdat', 'created', 'createdate', 'createddate', 'postedat', 'postdate', 'tweetdate', 'publishedat', 'timestamp', 'datetime', 'tarih'],
  text: ['posttext', 'tweettext', 'text', 'fulltext', 'content', 'postcontent', 'tweetcontent', 'post', 'tweet', 'gonderimetni', 'metin'],
  impressions: ['impressions', 'impressioncount', 'postimpressions', 'organicimpressions', 'views', 'viewcount', 'gosterimler', 'gosterim', 'goruntulenme', 'goruntulenmeler'],
  likes: ['likes', 'likecount', 'favorites', 'favourites', 'favoritecount', 'begeniler', 'begeni'],
  replies: ['replies', 'replycount', 'comments', 'yanitlar', 'yanit'],
  retweets: ['reposts', 'retweets', 'repostcount', 'retweetcount', 'yenidengonderiler'],
  quotes: ['quotes', 'quotecount', 'quoteposts', 'quotetweets'],
  bookmarks: ['bookmarks', 'bookmarkcount', 'saves', 'yerisaretleri'],
} as const;
type Column = keyof typeof COLUMNS;

const headerKey = (header: string) =>
  header.toLowerCase().replace(/ı/g, 'i').normalize('NFD').replace(/[^a-z0-9]/g, '');

function separatorOf(source: string): string {
  const header = source.split(/\r?\n/, 1)[0]!.replace(/"[^"]*"/g, '');
  const count = (sep: string) => header.split(sep).length;
  return [',', ';', '\t'].reduce((best, sep) => (count(sep) > count(best) ? sep : best));
}

function parseCsv(source: string): string[][] {
  const sep = separatorOf(source);
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  const endRow = () => {
    row.push(cell);
    if (row.some((value) => value.trim())) rows.push(row);
    row = [];
    cell = '';
  };
  for (let i = 0; i < source.length; i++) {
    const char = source[i]!;
    if (quoted) {
      if (char !== '"') cell += char;
      else if (source[i + 1] === '"') { cell += '"'; i++; }
      else quoted = false;
    } else if (char === '"' && !cell.trim()) { quoted = true; cell = ''; }
    else if (char === sep) { row.push(cell); cell = ''; }
    else if (char === '\n' || char === '\r') {
      if (char === '\r' && source[i + 1] === '\n') i++;
      endRow();
    } else cell += char;
  }
  endRow();
  return rows;
}

/** A whole, non-negative count such as 1200, "1,200", "1.200" or "1.2K". Null when it is not one. */
export function parseCount(raw: string): number | null {
  const value = raw.trim().replace(/[\s\u00a0]/g, '');
  const short = value.match(/^(\d+(?:[.,]\d+)?)([km])$/i);
  if (short) return Math.round(Number(short[1]!.replace(',', '.')) * (short[2]!.toLowerCase() === 'k' ? 1e3 : 1e6));
  if (/^\d{1,3}([.,]\d{3})+$/.test(value)) return Number(value.replace(/[.,]/g, ''));
  if (/^\d+(?:\.0+)?$/.test(value)) return Math.round(Number(value));
  return null;
}

/** The moment an X post was made, read from its ID. The export's own date has no time of day. */
function timeFromId(id: string): number | null {
  if (!/^\d{15,20}$/.test(id)) return null;
  const ms = Number(BigInt(id) >> 22n) + 1288834974657;
  return ms > Date.UTC(2011, 0, 1) && ms < Date.now() + 864e5 ? ms : null;
}

function parseDate(raw: string): number | null {
  const value = raw.trim();
  if (!/\d{4}|\d[/.-]\d/.test(value)) return null;
  // Spreadsheets in Turkey and much of Europe write 25.05.2026; Date.parse reads that month first.
  const dotted = value.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})(?:[ ,T]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
  if (dotted) {
    const [day, month, year, hour = 0, minute = 0, second = 0] = dotted.slice(1).map((part) => Number(part ?? 0)) as [number, number, number, number, number, number];
    const at = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
    return at.getUTCDate() === day && at.getUTCMonth() === month - 1 ? at.getTime() : null;
  }
  const ms = Date.parse(value);
  return Number.isNaN(ms) ? null : ms;
}

function idForText(text: string): string {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return `local-${(hash >>> 0).toString(36)}-${text.length}`;
}

type Counts = Pick<HistoryPost, 'impressions' | 'likes' | 'replies' | 'retweets' | 'quotes' | 'bookmarks'>;

export function localPost(input: { id?: string; text: string; createdAt: number | null } & Partial<Counts> & { impressions: number }, now = new Date()): LocalPost {
  const text = input.text.trim().slice(0, MAX_TEXT);
  return {
    id: input.id || idForText(text),
    createdAt: new Date(input.createdAt ?? now.getTime()).toISOString(),
    text,
    kind: 'original',
    lang: /[ğüşıöçĞÜŞİÖÇ]/.test(text) ? 'tr' : /[a-z]/i.test(text) ? 'en' : 'und',
    mediaType: null,
    impressions: input.impressions,
    likes: input.likes ?? 0,
    replies: input.replies ?? 0,
    retweets: input.retweets ?? 0,
    quotes: input.quotes ?? 0,
    bookmarks: input.bookmarks ?? 0,
    followerCount: null,
    measuredAt: now.toISOString(),
    ...(input.createdAt == null ? { undated: true } : {}),
  };
}

/** Reads a per-post analytics CSV: X's content export, the older Tweet Activity export, or a sheet made by hand. */
export function importAnalyticsCsv(source: string, now = new Date()): CsvImport {
  const [header, ...rows] = parseCsv(source.replace(/^\uFEFF/, '').trim());
  if (!header) return { ok: false, problem: 'empty' };

  const keys = header.map(headerKey);
  const at = {} as Record<Column, number>;
  for (const column of Object.keys(COLUMNS) as Column[]) {
    const name = COLUMNS[column].find((alias) => keys.includes(alias));
    at[column] = name ? keys.indexOf(name) : -1;
  }
  // The account overview export has daily totals and no posts.
  if (at.text < 0) return { ok: false, problem: 'no_text_column' };
  if (at.impressions < 0) return { ok: false, problem: 'no_impressions_column' };

  const posts = new Map<string, LocalPost>();
  let replies = 0;
  let skipped = 0;
  for (const row of rows) {
    const cell = (column: Column) => (at[column] < 0 ? '' : (row[at[column]] ?? '').trim());
    const count = (column: Column) => parseCount(cell(column)) ?? 0;
    const text = cell('text').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
    const impressions = parseCount(cell('impressions'));
    if (!text || impressions == null) { skipped++; continue; }
    // The export mixes in replies, which start with the handle they answer.
    if (text.startsWith('@') || text.startsWith('RT @')) { replies++; continue; }
    if (!text.replace(/https?:\/\/\S+/g, '').trim()) { skipped++; continue; }

    // A spreadsheet may have turned the ID into 2.08E+18; the link still has it.
    const rawId = cell('id').replace(/^['=]+/, '');
    const id = cell('link').match(/status(?:es)?\/(\d+)/)?.[1] ?? (/^\d+$/.test(rawId) ? rawId : undefined);
    const dated = parseDate(cell('date'));
    const exact = id ? timeFromId(id) : null;
    const createdAt = exact != null && (dated == null || Math.abs(exact - dated) < 2 * 864e5) ? exact : dated;
    const post = localPost({
      id, text, createdAt, impressions,
      likes: count('likes'), replies: count('replies'), retweets: count('retweets'),
      quotes: count('quotes'), bookmarks: count('bookmarks'),
    }, now);
    posts.set(post.id, post);
  }
  if (posts.size === 0) return { ok: false, problem: 'no_rows' };
  return { ok: true, posts: [...posts.values()], replies, skipped };
}
