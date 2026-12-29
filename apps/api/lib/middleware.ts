import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit } from './rate-limit';
import type { ErrorResponse } from '@reach/shared-types';

/**
 * Best-effort client IP for rate-limiting anonymous callers. Vercel sets
 * x-real-ip and rewrites x-forwarded-for, so neither can be spoofed there.
 */
export function clientIp(request: NextRequest): string {
  return (
    request.headers.get('x-real-ip') ??
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    'anonymous'
  );
}

export function applyRateLimit(request: NextRequest, identifier: string): NextResponse | null {
  const url = new URL(request.url);
  const { allowed, remaining, resetIn } = checkRateLimit(identifier, url.pathname);

  if (!allowed) {
    const response = NextResponse.json(
      {
        success: false,
        error: `Rate limited. Try again in ${Math.ceil(resetIn / 1000)}s`,
        code: 'RATE_LIMITED',
      } satisfies ErrorResponse,
      { status: 429 },
    );
    response.headers.set('X-RateLimit-Remaining', '0');
    response.headers.set('Retry-After', String(Math.ceil(resetIn / 1000)));
    return response;
  }

  return null; // allowed
}
