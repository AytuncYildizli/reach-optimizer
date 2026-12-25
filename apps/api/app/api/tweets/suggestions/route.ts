import { NextRequest, NextResponse } from 'next/server';
import { applyRateLimit, authenticateRequest } from '@lib/middleware';
import { prisma } from '@lib/db';
import { env } from '@lib/env';
import { extractJson } from '@reach/ai-checks';

export const runtime = 'nodejs';
export const maxDuration = 30;

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}

export async function GET(request: NextRequest) {
  // Signed-in users only: this route spends the server's Anthropic key
  // and/or stores user data, so anonymous callers are rejected.
  const auth = await authenticateRequest(request);
  if (auth instanceof NextResponse) return auth;
  const userId = auth.userId;

  const rateLimited = applyRateLimit(request, userId);
  if (rateLimited) return rateLimited;

  if (!env.ANTHROPIC_API_KEY) {
    return NextResponse.json(
      { success: false, error: 'AI features not configured', code: 'INTERNAL_ERROR' },
      { status: 503 },
    );
  }

  // Fetch user's past high-scoring tweets for context
  let topTweets: { content: string; reachScore: number }[] = [];
  if (userId) {
    topTweets = await prisma.trackedTweet.findMany({
      where: { userId },
      orderBy: { reachScore: 'desc' },
      take: 5,
      select: { content: true, reachScore: true },
    });
  }

  const topTweetsContext =
    topTweets.length > 0
      ? topTweets.map((t, i) => `${i + 1}. (Score: ${t.reachScore}) ${t.content}`).join('\n')
      : 'No previous tweets available.';

  const userPrompt = `You are a Twitter/X viral content strategist. Generate 3-5 tweet suggestions optimized for maximum reach and engagement.

${topTweets.length > 0 ? `Here are the user's top-performing tweets for reference:\n${topTweetsContext}\n\nGenerate new tweets that match this user's style and voice but explore fresh angles.` : 'Generate broadly appealing tweet suggestions using proven viral patterns.'}

Rules for high-reach tweets:
- Strong hooks in the first line
- Use power words and curiosity gaps
- Keep under 280 characters
- Avoid AI slop (no "game-changer", "dive into", "here's the thing")
- Include a clear call-to-action or engagement trigger

Return ONLY a JSON array with this exact format, no other text:
[{"text": "tweet text here", "predictedScore": 85, "topic": "topic category"}]`;

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1024,
        temperature: 0.7,
        messages: [{ role: 'user', content: userPrompt }],
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Anthropic API ${response.status}: ${errText.substring(0, 200)}`);
    }

    const data = await response.json();
    const parsed = extractJson(data.content?.[0]?.text, isIdeaList);
    if (!isIdeaList(parsed)) throw new Error('Model reply held no suggestions');
    const suggestions = parsed.filter(hasText);

    return NextResponse.json({ success: true, suggestions });
  } catch (error) {
    // The upstream error body stays in the server log, not in the response.
    console.error('[Suggestions] AI generation failed:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to generate suggestions', code: 'INTERNAL_ERROR' },
      { status: 500 },
    );
  }
}

/** The list the prompt asks for: at least one entry with tweet text. */
function isIdeaList(value: unknown): value is unknown[] {
  return Array.isArray(value) && value.some(hasText);
}

function hasText(item: unknown): item is { text: string } {
  const text = (item as { text?: unknown } | null)?.text;
  return typeof text === 'string' && text.trim().length > 0;
}
