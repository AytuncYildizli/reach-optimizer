import type { TweetInput } from '@reach/shared-types';

/**
 * Request bodies are untrusted. Routes read them through these parsers so the
 * engine, the model prompt, and the database only ever see checked values.
 */

/** X Premium long posts top out at 25,000 characters. Nothing longer is a draft. */
export const MAX_DRAFT_CHARS = 25_000;
/** Free-text context a caller may add to a reply-template request. */
export const MAX_CONTEXT_CHARS = 500;
/** A quoted post is shown as a card, so only its opening matters to the engine. */
const MAX_QUOTED_CHARS = 1_000;
const MAX_URL_CHARS = 2_048;
/** Largest value a Postgres `integer` column holds. */
const INT4_MAX = 2_147_483_647;

const MEDIA_TYPES = ['image', 'video', 'gif', 'poll'] as const;
const PLATFORMS = ['x', 'linkedin', 'threads'] as const;

export type MediaType = (typeof MEDIA_TYPES)[number];
export type JsonObject = Record<string, unknown>;
export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };

const DRAFT_ERROR = `content must be a non-empty string of at most ${MAX_DRAFT_CHARS} characters`;

/** The request body as a JSON object, or null for invalid JSON, arrays, and primitives. */
export async function readJsonObject(request: { json(): Promise<unknown> }): Promise<JsonObject | null> {
  try {
    const body: unknown = await request.json();
    return body !== null && typeof body === 'object' && !Array.isArray(body)
      ? (body as JsonObject)
      : null;
  } catch {
    return null;
  }
}

/** Draft text the engine and the model may read, or null when it is not usable. */
export function draftText(value: unknown, minLength = 1): string | null {
  if (typeof value !== 'string' || value.length > MAX_DRAFT_CHARS) return null;
  return value.trim().length >= minLength ? value : null;
}

export function mediaType(value: unknown): MediaType | undefined {
  return MEDIA_TYPES.find((type) => type === value);
}

/** A string cut to `maxLength`, or undefined when the value is not a string. */
export function boundedString(value: unknown, maxLength: number): string | undefined {
  return typeof value === 'string' ? value.slice(0, maxLength) : undefined;
}

/** A finite number rounded and clamped to the range, or null for anything else. */
export function boundedInt(value: unknown, min: number, max: number): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  return Math.min(max, Math.max(min, Math.round(value)));
}

/** The engine input for POST /api/analyze. */
export function parseAnalyzeRequest(body: JsonObject | null): Parsed<TweetInput> {
  const text = draftText(body?.content);
  if (!body || text === null) return { ok: false, error: DRAFT_ERROR };
  return {
    ok: true,
    value: {
      text,
      platform: PLATFORMS.find((platform) => platform === body.platform) ?? 'x',
      isThread: body.isThread === true,
      hasMedia: body.hasMedia === true,
      mediaType: mediaType(body.mediaType),
      isQuoteTweet: body.isQuoteTweet === true,
      quotedText: boundedString(body.quotedText, MAX_QUOTED_CHARS),
      quotedMediaType: mediaType(body.quotedMediaType),
      // Older clients do not send postsToday; the signal then stays non-applicable.
      postsToday: boundedInt(body.postsToday, 0, 1_000) ?? undefined,
    },
  };
}
