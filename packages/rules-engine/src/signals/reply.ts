import type { PostContext, SignalScore } from '@reach/shared-types';
import {
  buildSignalScore,
  endsWithQuestion,
  hasControversyMarker,
  hasOpinionMarker,
  SECOND_PERSON_REGEX,
} from './_helpers';

export const REPLY_MAX = 12;

// Detect "X or Y" framing. "Team" counts only when one sentence sets it
// against another side: "team A or team B", or a question such as "Team A or
// B?". The A)/B) options sit on one line, or each starts a line of its own
// with at most five lines between them. The em-dash variant is lifted out of
// the \b...\b group because — is a non-word char and word-boundaries don't
// anchor to it.
const CHOICE_REGEX =
  /\b(?:this or that|which one)\b|\bteam\b[^\n.?!]{1,40}?\b(?:or|vs\.?)\s(?:\s*team\b|[^\n.?!]{1,40}\?)|a\)\s.*b\)|^[ \t]*a\)\s.*\r?\n(?:.*\r?\n){0,5}?[ \t]*b\)|\bor\s+[-—]/im;

export function predictReply(ctx: PostContext): SignalScore {
  return buildSignalScore(ctx, {
    signal: 'reply',
    type: 'positive',
    bucket: 'engagement',
    max: REPLY_MAX,
    rules: [
      {
        name: 'ends_with_question',
        weight: 4,
        test: (c) => endsWithQuestion(c.text),
      },
      {
        name: 'uses_second_person',
        weight: 2,
        test: (c) => SECOND_PERSON_REGEX.test(c.text),
      },
      {
        name: 'takes_a_position',
        weight: 3,
        test: (c) => hasOpinionMarker(c.text),
      },
      {
        name: 'choice_framing',
        weight: 2,
        test: (c) => CHOICE_REGEX.test(c.text),
      },
      {
        name: 'controversy_marker',
        weight: 1,
        test: (c) => hasControversyMarker(c.text),
      },
    ],
    suggestionWhenLow:
      'Replies are the king signal. End with a question or take a stance.',
  });
}
