import { describe, expect, it } from 'vitest';
import { ScoreEngine } from '../../engine';
import type { SignalName } from '@reach/shared-types';

const engine = new ScoreEngine();

/** The sub-rules of one signal that fire on a plain text post. */
function fired(signal: SignalName, text: string): string[] {
  const result = engine.evaluate({ text, platform: 'x', isThread: false, hasMedia: false });
  return result.signalScores[signal].firedRules;
}

describe('reply: ends_with_question', () => {
  it('fires when the question closes the post', () => {
    expect(fired('reply', 'Which editor do you use every day?')).toContain('ends_with_question');
    expect(fired('reply', 'Which editor do you use every day? (asking for a friend?)')).toContain('ends_with_question');
  });

  it('fires when only an emoji, more punctuation, a quote mark or a link follows the question', () => {
    const englandFlag = '\u{1F3F4}\u{E0067}\u{E0062}\u{E0065}\u{E006E}\u{E0067}\u{E007F}';
    for (const ending of ['? 👇', '?👇🏽', '? 🇹🇷', `? ${englandFlag}`, '?!', '??', '?"', '?”', '? https://example.com/editors']) {
      expect(fired('reply', `Which editor do you use every day${ending}`), ending).toContain('ends_with_question');
    }
  });

  it('fires when the question mark comes right after a link', () => {
    expect(fired('reply', 'Have you read https://example.com/post?')).toContain('ends_with_question');
    expect(fired('reply', 'Did you read the post (https://example.com/a)?')).toContain('ends_with_question');
  });

  it('reads a post of the longest accepted length without slowing down', () => {
    const started = performance.now();
    fired('reply', '?'.repeat(24_990) + 'abc');
    fired('reply', '?!'.repeat(12_490) + 'abc');
    fired('reply', 'a)\n'.repeat(8_330));
    // These took 1.7 seconds together when the patterns backtracked.
    expect(performance.now() - started).toBeLessThan(300);
  });

  it('does not fire when the post goes on after the question', () => {
    expect(fired('reply', 'Which editor do you use? I switched to a new one last year.')).not.toContain('ends_with_question');
    expect(fired('reply', 'Read the guide at https://example.com/faq?topic=editors')).not.toContain('ends_with_question');
  });
});

describe('reply: choice_framing', () => {
  it('fires on a choice between two sides', () => {
    expect(fired('reply', 'Team tabs or team spaces')).toContain('choice_framing');
    expect(fired('reply', 'Team iOS vs team Android, pick a side')).toContain('choice_framing');
    expect(fired('reply', 'Pick one: A) React B) Vue')).toContain('choice_framing');
    expect(fired('reply', 'Coffee, this or that')).toContain('choice_framing');
  });

  it('fires however the two teams are named', () => {
    for (const post of [
      'Team Fenerbahçe or team Galatasaray?',
      'Team dark mode or team light mode?',
      'Are you team iOS, or team Android?',
      'Team C++ or team Rust?',
      'Team iPhone 🍎 or team Android 🤖?',
      'Team Messi or Ronaldo?',
      'Are you team iOS or Android?',
    ]) {
      expect(fired('reply', post), post).toContain('choice_framing');
    }
  });

  it('fires when the options are on separate lines', () => {
    expect(fired('reply', 'Pick one:\nA) React\nB) Vue')).toContain('choice_framing');
    expect(fired('reply', 'Pick one:\r\nA) React\r\n\r\nB) Vue')).toContain('choice_framing');
  });

  it('does not fire when a) and b) are not the start of two options', () => {
    expect(fired('reply', 'See appendix a) for details.\nThen item b) follows.')).not.toContain('choice_framing');
    expect(fired('reply', 'Plan a) is dead.\n\nLong story.\n\nPlan b) lives.')).not.toContain('choice_framing');
  });

  it('does not fire on a post that only mentions a team', () => {
    expect(fired('reply', 'Our team shipped the new billing page this morning.')).not.toContain('choice_framing');
    expect(fired('reply', 'Proud of the team behind this launch.')).not.toContain('choice_framing');
    expect(fired('reply', 'My team will ship it today or tomorrow.')).not.toContain('choice_framing');
  });
});

describe('report: spam_chars', () => {
  it('fires on a stretched word and on a run of shouting punctuation', () => {
    expect(fired('report', 'This is sooooooooo good')).toContain('spam_chars');
    expect(fired('report', 'BUY NOW!!!!!!!!')).toContain('spam_chars');
    expect(fired('report', 'Really???????')).toContain('spam_chars');
    expect(fired('report', 'Çoooooooook güzel')).toContain('spam_chars');
    expect(fired('report', 'To the moon $$$$$$$$')).toContain('spam_chars');
    expect(fired('report', '❗❗❗❗❗❗❗ alert')).toContain('spam_chars');
    expect(fired('report', 'no！！！！！！！！')).toContain('spam_chars');
  });

  it('does not fire on a round number, a divider line or indentation', () => {
    expect(fired('report', 'We just crossed $10000000 in revenue')).not.toContain('spam_chars');
    expect(fired('report', 'Notes from today\n-----------\nWe shipped the billing page')).not.toContain('spam_chars');
    expect(fired('report', 'def main():\n        return the_answer')).not.toContain('spam_chars');
    expect(fired('report', 'Wait for it..........')).not.toContain('spam_chars');
  });
});

describe('ad_disclosure: referral_link_without_disclosure', () => {
  it('fires on a referral or affiliate link', () => {
    expect(fired('ad_disclosure', 'Try it here https://example.com/?ref=bob')).toContain('referral_link_without_disclosure');
    expect(fired('ad_disclosure', 'Try it here https://example.com/?ref_id=bob')).toContain('referral_link_without_disclosure');
    expect(fired('ad_disclosure', 'Try it here https://example.com/ref/bob')).toContain('referral_link_without_disclosure');
  });

  it('does not fire on the tracking parameters X adds to its own links', () => {
    const embed = 'Great thread on pricing https://twitter.com/someone/status/123?ref_src=twsrc%5Etfw';
    expect(fired('ad_disclosure', embed)).toEqual([]);
    expect(fired('ad_disclosure', 'Via https://x.com/someone/status/123?ref_src=twsrc%5Etfw&ref_url=https%3A%2F%2Fexample.com')).toEqual([]);
  });
});

describe('typographic apostrophes', () => {
  it('score the same as straight ones', () => {
    const straight = "You're an idiot if you still deploy on Fridays.";
    const curly = 'You’re an idiot if you still deploy on Fridays.';
    expect(fired('block_author', curly)).toEqual(fired('block_author', straight));
    expect(fired('block_author', curly)).toContain('ad_hominem');

    const opener = "Here's why our onboarding failed and what we changed after it.";
    expect(fired('not_dwelled', opener.replace("'", '’'))).toEqual(fired('not_dwelled', opener));
    expect(fired('not_dwelled', opener)).toContain('generic_opener');
  });
});
