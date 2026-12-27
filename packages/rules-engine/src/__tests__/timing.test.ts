import { describe, expect, it } from 'vitest';
import { buildTimingData } from '../timing';

const at = (iso: string, timezone = 'UTC') => buildTimingData(timezone, new Date(iso));

describe('buildTimingData', () => {
  it('says so during a good window, in the timezone it was given', () => {
    // Tuesday 09:30 UTC is 12:30 in Istanbul.
    expect(at('2026-12-29T09:30:00Z').currentStatus).toBe('good_now');
    expect(at('2026-12-29T09:30:00Z', 'Europe/Istanbul').currentStatus).toBe('good_now');
    expect(at('2026-12-29T12:30:00Z', 'Europe/Istanbul').currentStatus).not.toBe('good_now');
  });

  it('names the next window', () => {
    expect(at('2026-12-28T15:00:00Z', 'Europe/Istanbul').message).toBe('Best time to post: in 18h (Tue 12:00 PM)');
  });

  it('counts from midnight, not from hour 24', () => {
    // Monday 00:30, so Tuesday 09:00 is a day and a half away.
    expect(at('2026-12-28T00:30:00Z').message).toBe('Best time to post: Tue 9:00 AM (1d)');
  });
});
