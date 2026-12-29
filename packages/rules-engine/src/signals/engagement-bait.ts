import type { EngagementBaitKind, SignalName, SignalScore } from '@reach/shared-types';
import { stripUrls } from './_helpers';
import { hasListedWords } from './languages';

// X labels posts that ask for engagement outright (Grok spam policy
// SpamPromotesReplies / Shares / Clicks) and its ranker then drops the
// matching prediction heads: vm-ranker/scoring/value_model.rs
// `exclude_ineligible_heads` in xai-org/x-algorithm 613091d. Reply bait also
// gets the clicks label. The classifier prompt is not public, so these
// patterns only catch explicit asks.

const REPLY_BAIT: RegExp[] = [
  /\b(comment|reply|type|drop|say)\s+["'“‘]?[\w\s-]{1,20}?["'”’]?\s+(and|&)\s+i['’]?ll\b/i,
  /\b(comment|reply)\s+(below|down below|👇)/i,
  /\bdrop\s+(a|an|your)\s+(comment|reply|emoji|🔥|❤️|👇|"[^"]{1,15}")/i,
  /\b(drop|leave)\s+(a\s+)?(comment|reply)\s+(below|if|and)\b/i,
  /\btag\s+(someone|a friend|your friends?|3 friends|two friends)\s+(who|that)\b/i,
  /\breply\s+with\s+(an?\s+)?((emojis?|yes|no)(?![\p{L}\p{M}\p{N}_])|["'“‘][^"'”’]{1,15}["'”’])/iu,
];

const SHARE_BAIT: RegExp[] = [
  /\b(rt|retweet|repost)\s+(if|to|this if|this so|for)\b/i,
  /\b(please|pls|plz)\s+(rt|retweet|repost|share)\b/i,
  /\bshare\s+this\s+(if|with everyone|everywhere|to)\b/i,
  /\b(send|forward)\s+this\s+to\s+(someone|a friend|everyone|your)\b/i,
  /\bspread\s+the\s+word\b/i,
];

const CLICK_BAIT: RegExp[] = [
  /\b(click|tap)\s+(here|the link|this link|my link|below)\b/i,
  /\blink\s+in\s+(my\s+)?bio\b/i,
];

// What the author does is no request: "I reply with notes", "We'll send this to everyone who joins".
// "Can we retweet this" is one.
const OWN_ACTION =
  /(?<!\b(?:can|could) )\b((?:i|we)(?:['’]ll)?) (?:\w+ )?(?:comment|reply|type|drop|leave|say|tag|rt|retweet|repost|share|send|forward|spread|click|tap)\b/gi;

const EXCLUDED_HEADS: Record<EngagementBaitKind, readonly SignalName[]> = {
  promotes_replies: ['reply', 'click', 'cont_click_dwell_time'],
  promotes_shares: ['share', 'share_via_dm', 'share_via_copy_link'],
  promotes_clicks: ['click', 'cont_click_dwell_time'],
};

const ADVICE: Record<EngagementBaitKind, string> = {
  promotes_replies:
    'Asking for replies outright ("comment below", "reply YES and I\'ll...") gets the post labeled as reply bait. X then ignores predicted replies and clicks. Ask a real question instead.',
  promotes_shares:
    'Asking for shares ("RT if", "share this", "send this to a friend") gets the post labeled as share bait. X then ignores predicted shares.',
  promotes_clicks:
    'Asking for clicks ("click here", "link in bio") gets the post labeled as click bait. X then ignores predicted clicks and time spent after the click.',
};

export function detectEngagementBait(text: string): EngagementBaitKind[] {
  // Never more than one space at a time: the patterns take seconds on thousands of them.
  const t = stripUrls(text).replace(/\s+/g, ' ').replace(OWN_ACTION, '$1.');
  const kinds: EngagementBaitKind[] = [];
  if (REPLY_BAIT.some((r) => r.test(t)) || hasListedWords(t, 'promotes_replies')) kinds.push('promotes_replies');
  if (SHARE_BAIT.some((r) => r.test(t)) || hasListedWords(t, 'promotes_shares')) kinds.push('promotes_shares');
  if (CLICK_BAIT.some((r) => r.test(t)) || hasListedWords(t, 'promotes_clicks')) kinds.push('promotes_clicks');
  return kinds;
}

/**
 * Zero the heads X drops for each detected bait label. Mutates `scores`.
 * The advice goes on the label's first head only, so it shows once.
 */
export function excludeIneligibleHeads(
  scores: Record<SignalName, SignalScore>,
  kinds: readonly EngagementBaitKind[],
): void {
  for (const kind of kinds) {
    EXCLUDED_HEADS[kind].forEach((name, i) => {
      const s = scores[name];
      if (!s.applicable || s.excludedBy) return;
      scores[name] = {
        ...s,
        score: 0,
        excludedBy: kind,
        suggestion: i === 0 ? ADVICE[kind] : undefined,
      };
    });
  }
}
