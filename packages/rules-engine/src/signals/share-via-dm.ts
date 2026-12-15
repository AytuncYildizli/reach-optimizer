import type { PostContext, SignalScore } from '@reach/shared-types';
import {
  buildSignalScore,
  hasInsiderFraming,
  hasNicheTargeting,
} from './_helpers';

export const DM_SHARE_MAX = 6;

export function predictShareViaDm(ctx: PostContext): SignalScore {
  return buildSignalScore(ctx, {
    signal: 'share_via_dm',
    type: 'positive',
    bucket: 'engagement',
    max: DM_SHARE_MAX,
    rules: [
      {
        name: 'insider_framing',
        weight: 3,
        test: (c) => hasInsiderFraming(c.text),
      },
      {
        name: 'niche_targeting',
        weight: 3,
        test: (c) => hasNicheTargeting(c.text),
      },
    ],
    suggestionWhenLow:
      'DM-shares are scored separately. Add insider framing or niche-targeted value.',
  });
}
