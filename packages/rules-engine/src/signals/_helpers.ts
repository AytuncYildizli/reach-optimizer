import type {
  PostContext,
  SignalBucket,
  SignalName,
  SignalScore,
  SignalType,
  SubRule,
} from '@reach/shared-types';
import { hasListedWords } from './languages';

export interface SubRuleDef {
  name: string;
  weight: number;
  test: (ctx: PostContext) => boolean | string;
}

export interface ScoreOpts {
  signal: SignalName;
  type: SignalType;
  bucket: SignalBucket;
  max: number;
  applicable?: boolean;
  rules: SubRuleDef[];
  suggestionWhenLow?: string;
  suggestionWhenHigh?: string;
}

export function buildSignalScore(ctx: PostContext, opts: ScoreOpts): SignalScore {
  const applicable = opts.applicable ?? true;
  const subRules: SubRule[] = [];

  if (!applicable) {
    return {
      signal: opts.signal,
      type: opts.type,
      bucket: opts.bucket,
      score: 0,
      max: opts.max,
      applicable: false,
      firedRules: [],
      subRules: [],
    };
  }

  let raw = 0;
  for (const r of opts.rules) {
    const result = r.test(ctx);
    const fired = Boolean(result);
    const evidence = typeof result === 'string' ? result : undefined;
    if (fired) raw += r.weight;
    subRules.push({ name: r.name, weight: r.weight, fired, evidence });
  }

  let score: number;
  if (opts.type === 'positive') {
    score = Math.max(0, Math.min(opts.max, raw));
  } else {
    score = Math.max(opts.max, Math.min(0, raw));
  }

  const firedRules = subRules.filter((r) => r.fired).map((r) => r.name);

  let suggestion: string | undefined;
  if (opts.type === 'positive') {
    if (score < opts.max * 0.4 && opts.suggestionWhenLow) suggestion = opts.suggestionWhenLow;
    else if (score >= opts.max * 0.7 && opts.suggestionWhenHigh) suggestion = opts.suggestionWhenHigh;
  } else {
    if (score < 0 && opts.suggestionWhenLow) suggestion = opts.suggestionWhenLow;
  }

  return {
    signal: opts.signal,
    type: opts.type,
    bucket: opts.bucket,
    score,
    max: opts.max,
    applicable: true,
    firedRules,
    subRules,
    suggestion,
  };
}

// Reusable predicate helpers --------------------------------------------------

export const URL_REGEX = /https?:\/\/\S+/i;
// The last question mark may be followed by "!", a closing quote or bracket,
// and emoji ("Which one? 👇", "Hangisi? 🇹🇷"), but not by more words. The
// ranges are the parts of an emoji sequence: joiner, variation selector, skin
// tones, flag letters and flag tags. One class with no "?" in it, so a long
// run of "?" cannot make the pattern backtrack.
const CLOSING_QUESTION =
  /[?？][\s!！)\]"'”»）」』】\p{Extended_Pictographic}\u200d\ufe0f\u{1f3fb}-\u{1f3ff}\u{1f1e6}-\u{1f1ff}\u{e0020}-\u{e007f}]*$/u;

/** True when the post ends on a question. A link after the question does not count as more text. */
export function endsWithQuestion(text: string): boolean {
  // A keycap emoji ("1️⃣") starts with a plain digit, so it cannot join the class above.
  const post = text.replace(/[0-9#*]\ufe0f?\u20e3/g, ' ').trim();
  // The link pattern takes a "?" typed right after a link with it, so the post is read both ways.
  return CLOSING_QUESTION.test(post) || CLOSING_QUESTION.test(stripUrls(post).trim());
}

export const SECOND_PERSON_REGEX = /\b(you|your|you're|yourself)\b/i;
export const FIRST_PERSON_REGEX = /\bI(?:'m|'ve| )/;
export const NUMBER_REGEX = /\$[\d,]+|\d+%|\b\d{2,}\b/;

export function startsWithAny(text: string, prefixes: string[]): boolean {
  const lower = text.trimStart().toLowerCase();
  return prefixes.some((p) => lower.startsWith(p));
}

export function containsAny(text: string, needles: string[]): boolean {
  const lower = text.toLowerCase();
  return needles.some((n) => lower.includes(n));
}

// Scripts written without spaces between words.
const UNSPACED = /[\p{scx=Han}\p{scx=Hiragana}\p{scx=Katakana}\p{scx=Thai}\p{scx=Lao}\p{scx=Khmer}\p{scx=Myanmar}]/u;
const segmenter = new Intl.Segmenter(undefined, { granularity: 'word' });

export function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).reduce((sum, token) => {
    if (!UNSPACED.test(token)) return sum + 1;
    let words = 0;
    for (const part of segmenter.segment(token)) if (part.isWordLike) words++;
    return sum + Math.max(1, words);
  }, 0);
}

const WIDE = /[\p{scx=Han}\p{scx=Hiragana}\p{scx=Katakana}\p{scx=Hangul}\u3000-\u303f\uff01-\uff60]/gu;

/**
 * Length for the scoring thresholds. Like X, it counts every link as 23
 * characters and a Chinese, Japanese or Korean character twice.
 */
export function textLength(text: string): number {
  const counted = text.replace(/https?:\/\/[!-~]*[\w/=#&%+-]/g, 'x'.repeat(23));
  return counted.length + (counted.match(WIDE)?.length ?? 0);
}

export function hasOpinionMarker(text: string): boolean {
  return /\b(I think|in my opinion|hot take|unpopular opinion|truth is|the reality is|here'?s the truth|controversial|nobody talks about|change my mind)\b/i.test(
    text,
  ) || hasListedWords(text, 'opinion');
}

export function hasControversyMarker(text: string): boolean {
  return /\b(actually|wrong|overrated|underrated|hate to say|controversial|disagree|but actually)\b/i.test(
    text,
  ) || hasListedWords(text, 'controversy');
}

export function hasAphoristicShape(text: string): boolean {
  const trimmed = text.trim();
  const length = textLength(trimmed);
  if (length > 200) return false;
  if (length < 20) return false;
  // Short, single-sentence, declarative, no questions
  const sentences = trimmed.split(/[.!?]\s+|[。！？]\s*/).filter(Boolean);
  return sentences.length <= 2 && !/[?？]/.test(trimmed);
}

export function hasListShape(text: string): boolean {
  // numbered or bulleted list
  return /(^|\n)\s*(\d+[.)]\s|[-*•]\s)/.test(text) || /\b(\d+)\s+(ways|reasons|things|tips|lessons|rules|steps|examples)\b/i.test(text);
}

export function hasInsiderFraming(text: string): boolean {
  return /\b(the trick|the secret|nobody tells you|what (they|nobody) won'?t tell you|hidden|insider|behind the scenes|the real reason|truth (about|behind))\b/i.test(
    text,
  );
}

export function hasNicheTargeting(text: string): boolean {
  return /\b(every (designer|engineer|founder|PM|marketer|writer|dev|developer|manager|CEO|CTO|CMO|recruiter|teacher|parent|student) should|if you'?re a)\b/i.test(
    text,
  );
}

export function hasParagraphBreaks(text: string): boolean {
  return /\n\s*\n/.test(text);
}

export function isWallOfText(text: string): boolean {
  const trimmed = text.trim();
  return textLength(trimmed) > 300 && !hasParagraphBreaks(trimmed);
}

const PAYOFF_MARKERS =
  /^(?:(?:that'?s why|which means|the lesson|lesson|the takeaway|takeaway|bottom line|tl;?dr|in short|the fix|the answer|moral)\b|(?:net|result|verdict):)/i;

// "So" opens a conclusion only when it is a full statement, not "So yeah." or
// "So many people get this wrong?".
const SO_CONCLUSION = /^so,?\s+(?!many\b|much\b|yeah\b|true\b)\S+(?:\s+\S+){2,}/i;

// Hooks that promise something the hook itself doesn't state. "Wait for it"
// is excluded: it is a video caption cue that vqv rewards. "The trick is ..."
// is excluded: it usually states the trick inline.
const CURIOSITY_HOOK =
  /\b(you won'?t believe|here'?s what happened|nobody tells you|this changed everything)\b/i;

// Numbers that carry meaning (money, percent, a count with a unit), not years
// or clock times.
export const SPECIFIC_NUMBER_REGEX =
  /\$[\d,]+|\d+(?:\.\d+)?%|\b\d[\d,.]*\s?(?:x|k|m|users|customers|clients|days|weeks|months|hours|minutes|mins|seconds|people|posts|followers|views|signups|steps|lines)\b/i;

export function stripUrls(text: string): string {
  return text.replace(/https?:\/\/\S+/gi, '');
}

// X's retrieval model (Oct 2026) is trained to surface posts people read all
// the way through. A multi-line post that lands a conclusion on its final line
// rewards readers who reach the end.
export function hasReadThroughPayoff(text: string): boolean {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  if (lines.length < 2) return false;
  const last = lines[lines.length - 1]!;
  if (last.endsWith('?')) return false;
  return PAYOFF_MARKERS.test(last) || SO_CONCLUSION.test(last);
}

export function hasCuriosityHook(text: string): boolean {
  return CURIOSITY_HOOK.test(text);
}

// A curiosity hook that the post itself never pays off: readers bail before
// the end, which reads as a scroll-past to the ranker.
export function hasHookWithoutPayoff(text: string): boolean {
  return hasCuriosityHook(text) && !hasReadThroughPayoff(text) && !URL_REGEX.test(text);
}

export function hasGenericOpener(text: string): boolean {
  const openers = [
    'so today',
    'let me explain',
    "here's why",
    "let's talk about",
    'i want to talk',
    'in this thread',
    'a thread on',
    'thread:',
    'nobody asked',
    'can we talk about',
    "i'm going to share",
  ];
  return startsWithAny(text, openers);
}

const AI_SLOP_WORDS = [
  'delve into',
  'navigate the',
  'tapestry',
  'in the realm of',
  'leverage',
  'paradigm',
  'unleash',
  'embark on',
  'utilize',
  'seamless',
  "it's important to note",
];

export function hasAiSlopWords(text: string): boolean {
  return containsAny(text, AI_SLOP_WORDS);
}

// A stretched word ("sooooooo") or a run of shouting: "!" and "?" in their
// ASCII, full-width and emoji forms, or a currency sign. Runs of digits,
// spaces, dots, divider characters and other emoji do not count: "$10000000",
// indented code, "-----------", "✅✅✅✅✅✅✅".
export function repeatedCharsSpam(text: string): boolean {
  return /([\p{L}\p{Sc}!?！？‼⁉❗❓❕❔])\1{6,}/u.test(text);
}

export function repeatedWordsSpam(text: string): boolean {
  return /\b(\w{3,})\b(?:\s+\1\b){3,}/i.test(text);
}

export function aggressiveTone(text: string): boolean {
  return /\b(idiot|moron|stupid|garbage|trash|kys|loser|pathetic|braindead|delusional)\b/i.test(
    text,
  ) || hasListedWords(text, 'insult');
}

export function adHominem(text: string): boolean {
  return /\byou(?:'re| are)\s+(an?\s+)?(idiot|moron|stupid|delusional|pathetic|loser|braindead)\b/i.test(
    text,
  ) || hasListedWords(text, 'directInsult');
}

export function selfPromoRatio(text: string): number {
  const pitches = (text.match(/\b(my (?:app|tool|product|book|course|newsletter|startup|company)|check out my|buy now|order now)\b/gi) ?? []).length;
  const links = (text.match(/https?:\/\/\S+/g) ?? []).length;
  const signUps = (text.match(/\b(signup|sign up)\b/gi) ?? []).length;
  // One link or one "sign up" with no pitch is an ordinary post. Without this
  // check every post of 16 words or fewer that carried a link counted as promo.
  if (pitches === 0 && links + signUps < 2) return 0;
  return (pitches + links + signUps) / Math.max(1, wordCount(text) / 10);
}
