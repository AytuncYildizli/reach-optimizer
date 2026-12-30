import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { SCORING_CONTRACT, scorePost } from '../forecast/features';

/**
 * Saved forecast models hold weights fitted on the signal scores. If the same
 * post can score differently, those weights no longer apply.
 *
 * Did this test fail because you changed a scoring rule on purpose? Raise
 * SCORING_CONTRACT by one and add a line here. Do not edit an existing line.
 */
const FINGERPRINTS: Record<number, string> = {
  1: '7d09df87e4ecfc78',
  2: '28c65a1fdc612513',
  3: '60401ed6751e478c',
};

const POSTS = [
  'gm',
  'RT if you agree',
  'Click here for the free checklist',
  'Comment "AI" and I\'ll DM you the full guide.',
  'Would you ship this? You can send it over, I reply with notes the same day.',
  'You are an idiot. Shut up, loser.',
  'spam spam spam spam aaaaaaaaaa free crypto, massive giveaway',
  'As a founder I built 3 apps and I grew one to 40k users. I never buy ads. Unpopular opinion: that is wrong for most SaaS teams.',
  'Zoom in and notice the hidden detail. Guess what it is 👇',
  'Use code SAVE20, my link: https://example.com/?ref=me',
  'So today I want to talk about leverage and synergy in the modern landscape',
  'Hot take: most dashboards are wrong. Which one would you delete first?',
  'We cut onboarding from 9 days to 2.\n\nThe trick was deleting steps.\n\nThat\'s why churn fell 31%.',
  '5 lessons from shipping every week:\n\n1. Small beats clever\n2. Users skim\n3. Cut scope twice\n\nWhich one surprised you?',
  'I spent 6 months on this and nobody tells you the hard part. Full breakdown of the numbers: https://example.com/report',
  'Every founder should read this before raising. Sponsored by Example. #ad',
  'Which editor do you use every day? 👇',
  'Team tabs or team spaces?',
  'Our team shipped $10000000 in invoices. You’re not ready for this.',
  'Our new report is out https://example.com/report?utm_campaign=' + 'a'.repeat(320),
  'Which one would you pick? 1️⃣',
  'Buna katılan herkes zavallı. Kapayın çenenizi, hepiniz aptalsınız.',
  'Bence bu araç fazla abartılıyor. Katılıyorsan RT yap',
  '我们上个月把整个后端迁移到了三台普通的服务器上，账单下降了很多。你们用什么？',
];

function fingerprint(): string {
  const rows = POSTS.flatMap((text) =>
    [
      { hasImage: false, hasVideo: false, isQuote: false },
      { hasImage: true, hasVideo: false, isQuote: false },
      { hasImage: false, hasVideo: true, isQuote: true },
    ].map((flags) => scorePost({ text, ...flags, postsToday: 6, recentTopics: ['onboarding', 'churn'] }).signals),
  );
  return createHash('sha256').update(JSON.stringify(rows)).digest('hex').slice(0, 16);
}

describe('scoring contract', () => {
  it('changes its number whenever a signal score changes', () => {
    expect(fingerprint()).toBe(FINGERPRINTS[SCORING_CONTRACT]);
  });
});
