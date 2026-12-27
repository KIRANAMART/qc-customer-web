// Token refresh (KAN-168). The refresh cookie only reaches /api/auth/*.
// - GET  /api/auth/refresh?next=/account  used by the proxy when the 15 min access token ran out on
//   a page load: rotates the tokens and goes back to `next` (as a guest if the session ended, or for
//   half a minute when the backend can't answer).
// - POST /api/auth/refresh                 the same for client code: 204, or 401 + cookies cleared.
import { cookies } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';
import { getAuthAdapter } from '@/lib/auth/adapters';
import { REFRESH_COOKIE, safeNextPath } from '@/lib/auth/config';
import { AuthError } from '@/lib/auth/errors';
import { refreshOnce } from '@/lib/auth/refresh-once';
import { authErrorResponse } from '@/lib/auth/route';
import {
  clearSessionCookies,
  isSameOriginJson,
  pauseRefresh,
  setSessionCookies
} from '@/lib/auth/session';
import type { AuthTokens } from '@/lib/auth/types';

async function refreshTokens(): Promise<AuthTokens | AuthError> {
  const refreshToken = (await cookies()).get(REFRESH_COOKIE)?.value;
  if (!refreshToken) {
    return new AuthError('INVALID_REFRESH_TOKEN', {
      message: 'Your session has ended. Sign in again.'
    });
  }
  try {
    return (await refreshOnce(refreshToken, (token) => getAuthAdapter().refresh(token))).tokens;
  } catch (e) {
    return e instanceof AuthError ? e : new AuthError('SERVER_ERROR');
  }
}

/** A refused token ends the session; an outage or too many calls keep it for the next try. */
const endsSession = ({ status }: AuthError) => status === 401 || status === 403;

export async function GET(req: NextRequest) {
  const next = safeNextPath(req.nextUrl.searchParams.get('next'));
  const result = await refreshTokens();
  // Relative Location: inside Docker req.url is http://0.0.0.0:3000, not the browser's URL.
  const res = new NextResponse(null, { status: 303, headers: { Location: next } });
  if (result instanceof AuthError) {
    if (endsSession(result)) clearSessionCookies(res);
    // Without this the proxy would send the browser straight back here, in a loop.
    else pauseRefresh(res);
  } else {
    setSessionCookies(res, result);
  }
  return res;
}

export async function POST(req: NextRequest) {
  if (!isSameOriginJson(req)) {
    return authErrorResponse(
      new AuthError('FORBIDDEN', { message: 'Cross-site request refused.' })
    );
  }
  const result = await refreshTokens();
  if (result instanceof AuthError) {
    const res = authErrorResponse(result);
    if (endsSession(result)) clearSessionCookies(res);
    return res;
  }
  const res = new NextResponse(null, { status: 204 });
  setSessionCookies(res, result);
  return res;
}
