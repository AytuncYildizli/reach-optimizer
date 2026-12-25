import { NextRequest, NextResponse } from 'next/server';
import { applyRateLimit, authenticateRequest } from '@lib/middleware';
import { prisma } from '@lib/db';
import { parseTrackRequest, readJsonObject } from '@lib/validation';

export const runtime = 'nodejs';

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}

export async function POST(request: NextRequest) {
  const parsed = parseTrackRequest(await readJsonObject(request));
  if (!parsed.ok) {
    return NextResponse.json(
      { success: false, error: parsed.error, code: 'VALIDATION_ERROR' },
      { status: 400 },
    );
  }

  // Signed-in users only: this route spends the server's Anthropic key
  // and/or stores user data, so anonymous callers are rejected.
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;
  const userId = auth.userId;

  const rateLimited = applyRateLimit(request, userId);
  if (rateLimited) return rateLimited;

  try {
    const tracked = await prisma.trackedTweet.create({
      data: { userId, ...parsed.value },
    });

    return NextResponse.json({
      success: true,
      data: {
        id: tracked.id,
        tweetUrl: tracked.tweetUrl,
        reachScore: tracked.reachScore,
      },
    });
  } catch (error) {
    console.error('[Track] DB save failed:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to save tracked tweet', code: 'INTERNAL_ERROR' },
      { status: 500 },
    );
  }
}
