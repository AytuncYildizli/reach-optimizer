import { NextRequest, NextResponse } from 'next/server';
import { applyRateLimit, authenticateRequest } from '@lib/middleware';
import { prisma } from '@lib/db';
import { parseTrackRequest, readJsonObject } from '@lib/validation';

export const runtime = 'nodejs';

/** Post IDs hold their creation time: milliseconds since this moment, above 22 low bits. */
const POST_ID_EPOCH_MS = 1_288_834_974_657;

/**
 * When the post was made. The request can come much later. An ID from the
 * future would keep the metrics cron on this row for good, so it counts as now.
 */
function postTime(xTweetId: string): Date {
  return new Date(Math.min(Number(BigInt(xTweetId) >> BigInt(22)) + POST_ID_EPOCH_MS, Date.now()));
}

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

  // The link must be a post by this user. Metrics of another account's post
  // would train the user's forecast on someone else's reach.
  const { tweetUrl, xTweetId } = parsed.value;
  if (!xTweetId) {
    return NextResponse.json(
      { success: false, error: 'tweetUrl must link to a post', code: 'VALIDATION_ERROR' },
      { status: 400 },
    );
  }

  try {
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { xUsername: true } });
    if (user?.xUsername.toLowerCase() !== new URL(tweetUrl).pathname.split('/')[1]?.toLowerCase()) {
      return NextResponse.json(
        { success: false, error: 'tweetUrl must link to your own post', code: 'VALIDATION_ERROR' },
        { status: 400 },
      );
    }

    // Two X tabs can report the same post.
    const tracked =
      (await prisma.trackedTweet.findFirst({ where: { userId, xTweetId } })) ??
      (await prisma.trackedTweet.create({
        data: { userId, ...parsed.value, postedAt: postTime(xTweetId) },
      }));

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
