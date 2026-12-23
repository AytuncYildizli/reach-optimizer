import { NextRequest, NextResponse } from 'next/server';
import { applyRateLimit, authenticateRequest } from '@lib/middleware';
import { prisma } from '@lib/db';

export const runtime = 'nodejs';

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}

export async function POST(request: NextRequest) {
  // 1. Parse and validate body
  let body: { tweetUrl?: string; content?: string; reachScore?: number; predictedReach?: number; optimized?: boolean };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { success: false, error: 'Invalid JSON body', code: 'VALIDATION_ERROR' },
      { status: 400 },
    );
  }

  if (!body.tweetUrl || typeof body.tweetUrl !== 'string') {
    return NextResponse.json(
      { success: false, error: 'tweetUrl is required', code: 'VALIDATION_ERROR' },
      { status: 400 },
    );
  }
  if (!body.content || typeof body.content !== 'string') {
    return NextResponse.json(
      { success: false, error: 'content is required', code: 'VALIDATION_ERROR' },
      { status: 400 },
    );
  }
  if (body.reachScore == null || typeof body.reachScore !== 'number') {
    return NextResponse.json(
      { success: false, error: 'reachScore is required and must be a number', code: 'VALIDATION_ERROR' },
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

  // 4. The link must be a post by this user. Metrics of another account's post
  //    would train the user's forecast on someone else's reach.
  const [, handle, xTweetId] = body.tweetUrl.match(/^https:\/\/(?:x|twitter)\.com\/(\w+)\/status\/(\d+)/) ?? [];
  if (!handle || !xTweetId) {
    return NextResponse.json(
      { success: false, error: 'tweetUrl must link to a post', code: 'VALIDATION_ERROR' },
      { status: 400 },
    );
  }

  // 5. Save to DB
  try {
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { xUsername: true } });
    if (user?.xUsername.toLowerCase() !== handle.toLowerCase()) {
      return NextResponse.json(
        { success: false, error: 'tweetUrl must link to your own post', code: 'VALIDATION_ERROR' },
        { status: 400 },
      );
    }

    const tracked = await prisma.trackedTweet.create({
      data: {
        userId,
        tweetUrl: body.tweetUrl,
        xTweetId,
        content: body.content,
        reachScore: body.reachScore,
        predictedReach: body.predictedReach ?? null,
        optimized: body.optimized ?? true,
        // A post ID holds its creation time. The request can come later.
        postedAt: new Date(Number(BigInt(xTweetId) >> BigInt(22)) + 1288834974657),
      },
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
