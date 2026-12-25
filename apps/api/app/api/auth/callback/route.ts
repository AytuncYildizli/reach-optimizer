import { NextRequest, NextResponse } from 'next/server';
import { env } from '@lib/env';
import { prisma } from '@lib/db';
import { createToken } from '@lib/auth';
import { loginFailedPage, loginSuccessPage } from '@lib/auth-callback-page';
import { applyRateLimit, clientIp } from '@lib/middleware';
import { readJsonObject } from '@lib/validation';
import type { AuthCallbackResponse, ErrorResponse } from '@reach/shared-types';

/**
 * Exchange auth code for token, fetch user, upsert DB, return JWT.
 */
async function handleOAuthCallback(
  code: string,
  codeVerifier: string,
): Promise<AuthCallbackResponse | ErrorResponse> {
  // Exchange code for access token
  const tokenResponse = await fetch('https://api.twitter.com/2/oauth2/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization: `Basic ${Buffer.from(`${env.X_CLIENT_ID}:${env.X_CLIENT_SECRET}`).toString('base64')}`,
    },
    body: new URLSearchParams({
      code,
      grant_type: 'authorization_code',
      redirect_uri: `${env.APP_URL}/api/auth/callback`,
      code_verifier: codeVerifier,
    }),
  });

  if (!tokenResponse.ok) {
    const errText = await tokenResponse.text().catch(() => '');
    console.error('[Auth] Token exchange failed:', tokenResponse.status, errText);
    return { success: false, error: 'Failed to exchange authorization code', code: 'INTERNAL_ERROR' };
  }

  const tokenData = (await tokenResponse.json()) as {
    access_token: string;
    refresh_token?: string;
  };

  // Fetch user profile from X API
  const userResponse = await fetch('https://api.twitter.com/2/users/me?user.fields=profile_image_url', {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  });

  if (!userResponse.ok) {
    return { success: false, error: 'Failed to fetch user profile', code: 'INTERNAL_ERROR' };
  }

  const userData = (await userResponse.json()) as {
    data: { id: string; username: string; name: string; profile_image_url?: string };
  };

  // Upsert user in database
  const user = await prisma.user.upsert({
    where: { xUserId: userData.data.id },
    update: {
      xUsername: userData.data.username,
      xDisplayName: userData.data.name,
      xProfileImage: userData.data.profile_image_url ?? null,
      xAccessToken: tokenData.access_token,
      xRefreshToken: tokenData.refresh_token ?? null,
    },
    create: {
      xUserId: userData.data.id,
      xUsername: userData.data.username,
      xDisplayName: userData.data.name,
      xProfileImage: userData.data.profile_image_url ?? null,
      xAccessToken: tokenData.access_token,
      xRefreshToken: tokenData.refresh_token ?? null,
    },
  });

  const token = await createToken(user.id);

  return {
    success: true,
    token,
    user: {
      id: user.id,
      xUsername: user.xUsername,
      xDisplayName: user.xDisplayName,
      xProfileImage: user.xProfileImage ?? '',
    },
  };
}

function htmlPage(html: string, status: number): NextResponse {
  return new NextResponse(html, { status, headers: { 'Content-Type': 'text/html' } });
}

/**
 * GET — browser redirect from X OAuth (user lands here after authorizing).
 * Returns an HTML page that posts the result back to the extension popup.
 */
export async function GET(request: NextRequest) {
  const rateLimited = applyRateLimit(request, clientIp(request));
  if (rateLimited) return rateLimited;

  const code = request.nextUrl.searchParams.get('code');
  const state = request.nextUrl.searchParams.get('state');

  if (!code || !state) {
    return new NextResponse('Missing code or state', { status: 400 });
  }

  // /api/auth/login sets both cookies. A callback without them did not start there.
  const savedState = request.cookies.get('x_oauth_state')?.value;
  const codeVerifier = request.cookies.get('x_pkce_verifier')?.value;
  if (!savedState || !codeVerifier) {
    return new NextResponse('Missing sign-in cookies — cookies may be blocked or expired', { status: 400 });
  }
  if (savedState !== state) {
    return new NextResponse('Invalid state — possible CSRF attack', { status: 403 });
  }

  try {
    const result = await handleOAuthCallback(code, codeVerifier);
    const response =
      'token' in result ? htmlPage(loginSuccessPage(result), 200) : htmlPage(loginFailedPage(), 502);

    // The cookies were set on /api/auth, and a cookie is only cleared on the path it was set on.
    for (const name of ['x_pkce_verifier', 'x_oauth_state']) {
      response.cookies.set(name, '', { httpOnly: true, secure: true, sameSite: 'lax', maxAge: 0, path: '/api/auth' });
    }

    return response;
  } catch {
    return new NextResponse('Authentication failed', { status: 500 });
  }
}

/**
 * POST — extension service worker sends code directly (no browser redirect).
 * Used when extension intercepts the redirect URL.
 */
export async function POST(request: NextRequest) {
  const rateLimited = applyRateLimit(request, clientIp(request));
  if (rateLimited) return rateLimited;

  const body = await readJsonObject(request);
  const code = body?.code;
  // Extension-initiated flow uses plain verifier (no cookie available)
  const codeVerifier = body?.code_verifier;
  if (typeof code !== 'string' || !code) {
    return NextResponse.json(
      { success: false, error: 'Missing code', code: 'VALIDATION_ERROR' } satisfies ErrorResponse,
      { status: 400 },
    );
  }

  try {
    const result = await handleOAuthCallback(code, typeof codeVerifier === 'string' ? codeVerifier : '');

    if (!('token' in result)) {
      return NextResponse.json(result, { status: 502 });
    }

    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { success: false, error: 'Internal server error', code: 'INTERNAL_ERROR' } satisfies ErrorResponse,
      { status: 500 },
    );
  }
}
