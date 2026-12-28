import { NextRequest, NextResponse } from 'next/server';
import { readJsonObject } from '@lib/validation';
import { buildTimingData } from '@reach/rules-engine';
import type { TimingResponse, ErrorResponse } from '@reach/shared-types';

export const runtime = 'nodejs';

// ---------------------------------------------------------------------------
// Route handler
// ---------------------------------------------------------------------------

export async function OPTIONS() {
  return new NextResponse(null, { status: 204 });
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  return timingResponse(searchParams.get('timezone') ?? 'UTC');
}

export async function POST(request: NextRequest) {
  const body = await readJsonObject(request);
  if (!body) {
    return NextResponse.json(
      {
        success: false,
        error: 'Invalid JSON body',
        code: 'VALIDATION_ERROR',
      } satisfies ErrorResponse,
      { status: 400 },
    );
  }

  return timingResponse(body.timezone ?? 'UTC');
}

/** The posting windows for an IANA timezone name, or a 400 when `timezone` is not one. */
function timingResponse(timezone: unknown): NextResponse {
  if (!isTimezone(timezone)) {
    return NextResponse.json(
      {
        success: false,
        // Only text is echoed back: turning any other JSON value into text can throw.
        error: typeof timezone === 'string' ? `Invalid timezone: ${timezone}` : 'Invalid timezone',
        code: 'VALIDATION_ERROR',
      } satisfies ErrorResponse,
      { status: 400 },
    );
  }

  const data = buildTimingData(timezone);

  return NextResponse.json({ success: true, data } satisfies TimingResponse);
}

function isTimezone(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  try {
    Intl.DateTimeFormat(undefined, { timeZone: value });
    return true;
  } catch {
    return false;
  }
}
