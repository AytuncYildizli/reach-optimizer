import { describe, expect, it } from 'vitest';
import { trackingUrl } from './tweet-url';

describe('trackingUrl', () => {
  it('keeps the address of a page that is not a post', () => {
    expect(trackingUrl('https://x.com/home')).toBe('https://x.com/home');
    expect(trackingUrl('https://x.com/compose/post')).toBe('https://x.com/compose/post');
    expect(trackingUrl('https://x.com/ada')).toBe('https://x.com/ada');
  });

  it('drops the id of the post being replied to', () => {
    expect(trackingUrl('https://x.com/ada/status/1850000000000000001')).toBe('https://x.com/');
    expect(trackingUrl('https://x.com/ada/status/1850000000000000001/photo/1')).toBe('https://x.com/');
    expect(trackingUrl('https://twitter.com/ada/status/42?s=20')).toBe('https://twitter.com/');
  });

  it('never returns an address a status id can be read from', () => {
    for (const href of [
      'https://x.com/i/web/status/1850000000000000001',
      'https://x.com/home?next=/ada/status/42',
      'https://x.com/home#/ada/status/42',
    ]) {
      expect(trackingUrl(href)).not.toMatch(/status\/\d+/);
    }
  });

  it('drops the query string and fragment, which can carry the draft', () => {
    const draft = encodeURIComponent('a long draft '.repeat(400));
    expect(trackingUrl(`https://x.com/intent/post?text=${draft}`)).toBe('https://x.com/intent/post');
    expect(trackingUrl('https://x.com/home?lang=en#top')).toBe('https://x.com/home');
  });
});
