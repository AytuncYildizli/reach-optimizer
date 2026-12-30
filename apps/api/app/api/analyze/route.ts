import { NextRequest, NextResponse } from 'next/server';
import { applyRateLimit, clientIp } from '@lib/middleware';
import { ScoreEngine } from '@reach/rules-engine';
import { parseAnalyzeRequest, readJsonObject } from '@lib/validation';
import type { AnalyzeResponse, ErrorResponse } from '@reach/shared-types';

export const runtime = 'nodejs';

const engine = new ScoreEngine();

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}

/** The rules-engine score. Nothing is stored and no other service is called. */
export async function POST(request: NextRequest) {
  const parsed = parseAnalyzeRequest(await readJsonObject(request));
  if (!parsed.ok) {
    return NextResponse.json(
      { success: false, error: parsed.error, code: 'VALIDATION_ERROR' } satisfies ErrorResponse,
      { status: 400 },
    );
  }

  const rateLimited = applyRateLimit(request, clientIp(request));
  if (rateLimited) return rateLimited;

  // Older extensions read serverDelta.
  const response: AnalyzeResponse & { serverDelta: number } = {
    success: true,
    data: engine.evaluate(parsed.value),
    serverDelta: 0,
  };
  return NextResponse.json(response);
}
