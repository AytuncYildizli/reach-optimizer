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
  it('holds /api/analyze to ten requests a minute', () => {
    expect(allowedBeforeRefusal('caller-analyze', '/api/analyze')).toBe(10);
  });

  it('falls back to thirty requests a minute for other routes', () => {
    expect(allowedBeforeRefusal('caller-other', '/api/other')).toBe(30);
  });

  it('counts each caller separately', () => {
    expect(allowedBeforeRefusal('caller-a', '/api/analyze')).toBe(10);
    expect(checkRateLimit('caller-b', '/api/analyze').allowed).toBe(true);
  });

  it('reports the remaining budget and when it resets', () => {
    const first = checkRateLimit('caller-budget', '/api/analyze');
    expect(first).toMatchObject({ allowed: true, remaining: 9 });
    expect(first.resetIn).toBeGreaterThan(0);

    for (let i = 0; i < 9; i++) checkRateLimit('caller-budget', '/api/analyze');
    const refused = checkRateLimit('caller-budget', '/api/analyze');
    expect(refused).toMatchObject({ allowed: false, remaining: 0 });
    expect(refused.resetIn).toBeGreaterThan(0);
    expect(refused.resetIn).toBeLessThanOrEqual(60000);
  });
});
