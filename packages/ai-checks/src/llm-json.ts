/**
 * Models wrap JSON in a code fence or a sentence of prose often enough that
 * `JSON.parse` on the raw reply is not reliable, and the values inside are
 * whatever the model felt like sending. Everything that reads a model reply
 * goes through this file.
 */

import { postLength } from '@reach/shared-types';

/** Candidate start positions tried before giving up on a reply. */
const MAX_CANDIDATES = 20;

/**
 * The first JSON value in a model reply that `accept` takes, or null when
 * there is none. Prose can hold other bracketed spans that parse as JSON
 * ("Based on [1]: {...}"), so a caller that knows the shape it asked for
 * passes a test for it. Values nested inside a rejected or broken value are
 * not tried: they are some other field, not the answer.
 */
export function extractJson(
  raw: string | null | undefined,
  accept: (value: unknown) => boolean = () => true,
): unknown {
  if (!raw) return null;
  const text = raw.replace(/```(?:json)?/gi, '').trim();
  if (!text) return null;

  const whole = tryParse(text);
  if (whole.ok) return accept(whole.value) ? whole.value : null;

  let candidates = 0;
  for (let i = 0; i < text.length && candidates < MAX_CANDIDATES; i++) {
    if (text[i] !== '{' && text[i] !== '[') continue;
    candidates++;
    const slice = balancedSlice(text, i);
    // Never closed: the rest of the reply is inside a value that was cut off.
    if (slice === null) return null;
    const parsed = tryParse(slice);
    if (parsed.ok && accept(parsed.value)) return parsed.value;
    i += slice.length - 1;
  }
  return null;
}

/** True for `{...}`: not an array, not null, not a primitive. */
export function isJsonObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export interface SuggestionLimits {
  /** Shortest suggestion kept, in characters after trimming. */
  minLength?: number;
  /** Longest suggestion kept, after trimming and as X counts (see `postLength`). */
  maxLength?: number;
  /** Suggestions returned at most. */
  maxItems?: number;
}

/**
 * The text suggestions in a model reply shaped `{"suggestions": [...]}` or
 * `[...]`. Anything that is not a non-empty string within the limits is
 * dropped, so callers always get strings they can score or show.
 */
export function parseSuggestions(
  raw: string | null | undefined,
  limits: SuggestionLimits = {},
): string[] {
  const { minLength = 1, maxLength = Number.POSITIVE_INFINITY, maxItems = 10 } = limits;
  // The object the prompts ask for comes first; a bare list is the fallback.
  const parsed = extractJson(raw, hasSuggestionList) ?? extractJson(raw, isTextList);
  const list = hasSuggestionList(parsed) ? parsed.suggestions : parsed;
  if (!Array.isArray(list)) return [];

  const suggestions: string[] = [];
  for (const item of list) {
    if (suggestions.length >= maxItems) break;
    if (typeof item !== 'string') continue;
    const text = item.trim();
    if (text.length < minLength || postLength(text) > maxLength) continue;
    suggestions.push(text);
  }
  return suggestions;
}

/** A number the model reported, or null when it is missing, not finite, or out of range. */
export function numberInRange(value: unknown, min: number, max: number): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  return value >= min && value <= max ? value : null;
}

function hasSuggestionList(value: unknown): value is { suggestions: unknown[] } {
  return isJsonObject(value) && Array.isArray(value.suggestions);
}

function isTextList(value: unknown): boolean {
  return Array.isArray(value) && value.some((item) => typeof item === 'string');
}

function tryParse(text: string): { ok: true; value: unknown } | { ok: false } {
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false };
  }
}

/** The text from an opening bracket to the bracket that closes it. */
function balancedSlice(text: string, start: number): string | null {
  let depth = 0;
  let inString = false;
  let escaped = false;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') {
      inString = true;
    } else if (ch === '{' || ch === '[') {
      depth++;
    } else if (ch === '}' || ch === ']') {
      depth--;
      if (depth === 0) return text.slice(start, i + 1);
    }
  }
  return null;
}
