import { describe, expect, it } from 'vitest';
import { ScoreEngine } from '../../engine';
import { detectEngagementBait } from '../../signals/engagement-bait';

const engine = new ScoreEngine();
const evaluate = (text: string) =>
  engine.evaluate({ text, platform: 'x', isThread: false, hasMedia: false });

describe('engagement bait (X PROMOTES_* labels)', () => {
  it.each([
    ['Comment "AI" and I\'ll DM you the full guide.', 'promotes_replies'],
    ['Reply YES and I\'ll send the template', 'promotes_replies'],
    ['Drop a 🔥 if you want part 2', 'promotes_replies'],
    ['You reply YES and I\'ll send this to you', 'promotes_replies'],
    ['Reply with yes if you want the file', 'promotes_replies'],
    ['Reply with emojis only', 'promotes_replies'],
    ['Reply with ‘go’ and see', 'promotes_replies'],
    ['Reply with a "NO" to skip it', 'promotes_replies'],
    ['Tag someone who needs to hear this', 'promotes_replies'],
    ['RT if you agree', 'promotes_shares'],
    ['Please retweet, this matters', 'promotes_shares'],
    ['Can we please retweet this so the team sees it', 'promotes_shares'],
    ['Send this to a friend who is job hunting', 'promotes_shares'],
    ['Full breakdown, link in bio', 'promotes_clicks'],
    ['Click here for the free checklist', 'promotes_clicks'],
  ])('flags %j as %s', (text, kind) => {
    expect(detectEngagementBait(text)).toContain(kind);
  });

  it.each([
    'What would you change about your onboarding flow?',
    'I reply with data when people ask why we dropped Redis.',
    'We shipped the fix. Changelog: https://example.com/click-here',
    'Retweets used to matter more than replies. Not anymore.',
    'Our share of revenue from DMs grew 40% this quarter.',
    'Send the draft over and I usually reply with notes the same day.',
    'I reply with notes and I\'ll include line numbers.',
    'I usually drop a comment on posts like this one.',
    'We send this to everyone who joins the team.',
    'We\'ll send this to everyone who joins the team.',
    'Most founders reply with nothing at all.',
    'They reply with noël cards every December.',
    'They reply with yesterday\'s numbers every time.',
  ])('does not flag ordinary text %j', (text) => {
    expect(detectEngagementBait(text)).toEqual([]);
  });

  it('zeroes reply, click and click-dwell heads on reply bait, and warns once', () => {
    const honest = evaluate('What is the one tool you would never give up as a founder?');
    const bait = evaluate('What is the one tool you would never give up as a founder? Comment below 👇');
    expect(honest.signalScores.reply.score).toBeGreaterThan(0);
    for (const name of ['reply', 'click', 'cont_click_dwell_time'] as const) {
      expect(bait.signalScores[name].score, name).toBe(0);
    }
    expect(bait.signalScores.reply.excludedBy).toBe('promotes_replies');
    expect(bait.score).toBeLessThan(honest.score);
    const warnings = bait.suggestions.filter((s) => s.description.includes('reply bait'));
    expect(warnings).toHaveLength(1);
    expect(warnings[0]!.severity).toBe('warning');
  });

  it('zeroes all three share heads on share bait', () => {
    const r = evaluate('Insider tip for SaaS founders: churn hides in month 3. RT if this helped');
    for (const name of ['share', 'share_via_dm', 'share_via_copy_link'] as const) {
      expect(r.signalScores[name].score, name).toBe(0);
      expect(r.signalScores[name].excludedBy, name).toBe('promotes_shares');
    }
  });

  it('stays fast on thousands of spaces, and still sees the words around them', () => {
    const started = performance.now();
    expect(detectEngagementBait(`Reply ${' '.repeat(20_000)}with notes`)).toEqual([]);
    expect(detectEngagementBait(`Reply ${'I reply '.repeat(3_000)}with notes`)).toEqual([]);
    expect(detectEngagementBait(`Reply YES ${' '.repeat(20_000)}and I'll send it`)).toEqual(['promotes_replies']);
    expect(performance.now() - started).toBeLessThan(200);
  });

  it('learned weights cannot lift an excluded head back above zero', () => {
    const learned = new ScoreEngine({ 'signal:reply': 6 });
    const r = learned.evaluate({
      text: 'Which stack would you pick in 2027? Comment below',
      platform: 'x',
      isThread: false,
      hasMedia: false,
    });
    expect(r.signalScores.reply.score).toBe(0);
  });
});
