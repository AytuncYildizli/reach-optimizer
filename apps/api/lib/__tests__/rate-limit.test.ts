import { describe, expect, it } from 'vitest';
import { checkRateLimit } from '../rate-limit';

/** Calls made in a row until the limiter refuses one. The store is shared, so each test uses its own caller id. */
function allowedBeforeRefusal(identifier: string, endpoint: string, attempts = 50): number {
  for (let made = 0; made < attempts; made++) {
    if (!checkRateLimit(identifier, endpoint).allowed) return made;
  }
  return attempts;
}

describe('checkRateLimit', () => {
  it('holds the routes that call the model to five requests a minute', () => {
    expect(allowedBeforeRefusal('caller-optimize', '/api/tweets/auto-optimize')).toBe(5);
    expect(allowedBeforeRefusal('caller-ideas', '/api/tweets/suggestions')).toBe(5);
    expect(allowedBeforeRefusal('caller-replies', '/api/tweets/reply-suggestions')).toBe(5);
    expect(allowedBeforeRefusal('caller-suggest', '/api/suggest')).toBe(5);
  });

  it('limits the sign-in routes', () => {
    expect(allowedBeforeRefusal('caller-login', '/api/auth/login')).toBe(10);
    expect(allowedBeforeRefusal('caller-callback', '/api/auth/callback')).toBe(10);
  });

  it('falls back to thirty requests a minute for other routes', () => {
    expect(allowedBeforeRefusal('caller-other', '/api/tweets/track')).toBe(30);
  });

  it('counts each caller separately', () => {
    expect(allowedBeforeRefusal('caller-a', '/api/suggest')).toBe(5);
    expect(checkRateLimit('caller-b', '/api/suggest').allowed).toBe(true);
  });

  it('reports the remaining budget and when it resets', () => {
    const first = checkRateLimit('caller-budget', '/api/suggest');
    expect(first).toMatchObject({ allowed: true, remaining: 4 });
    expect(first.resetIn).toBeGreaterThan(0);

    for (let i = 0; i < 4; i++) checkRateLimit('caller-budget', '/api/suggest');
    const refused = checkRateLimit('caller-budget', '/api/suggest');
    expect(refused).toMatchObject({ allowed: false, remaining: 0 });
    expect(refused.resetIn).toBeGreaterThan(0);
    expect(refused.resetIn).toBeLessThanOrEqual(60000);
  });
});
