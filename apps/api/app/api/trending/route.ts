import { NextRequest, NextResponse } from 'next/server';
import { applyRateLimit, authenticateRequest } from '@lib/middleware';
import { getCachedTrends } from '@lib/trending';
import type { TrendingResponse, ErrorResponse } from '@reach/shared-types';

export const runtime = 'nodejs';

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}

export async function GET(request: NextRequest) {
  const woeidParam = request.nextUrl.searchParams.get('woeid');
  const woeid = woeidParam ? parseInt(woeidParam, 10) : 1;
  if (isNaN(woeid) || woeid <= 0) {
    return NextResponse.json({ success: false, error: 'Invalid woeid', code: 'VALIDATION_ERROR' } satisfies ErrorResponse, { status: 400 });
  }

  // Signed-in users only: the caller picks the region, and every region that
  // is not cached costs a paid upstream call.
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;

  const rateLimited = applyRateLimit(request, auth.userId);
  if (rateLimited) return rateLimited;

  try {
    const cached = await getCachedTrends(woeid);
    // A failed lookup expires after a minute, so a client does not hold on to it for the full window.
    const cacheExpiresIn = Math.max(0, Math.round((cached.expiresAt.getTime() - Date.now()) / 1000));
    // An authenticated response must not sit in a shared cache.
    return NextResponse.json({ success: true, data: { trends: cached.trends, fetchedAt: cached.fetchedAt.toISOString(), woeid: cached.woeid, cacheExpiresIn, stale: cached.stale } } satisfies TrendingResponse, { headers: { 'Cache-Control': `private, max-age=${cacheExpiresIn}` } });
  } catch {
    return NextResponse.json({ success: false, error: 'Failed to fetch trends', code: 'INTERNAL_ERROR' } satisfies ErrorResponse, { status: 500 });
  }
}
