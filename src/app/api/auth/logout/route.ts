// POST /api/auth/logout -> ends this device's session only (no confirm, W5.4) and clears the cookies.
import { NextResponse, type NextRequest } from 'next/server';
import { getAuthAdapter } from '@/lib/auth/adapters';
import { ACCESS_COOKIE } from '@/lib/auth/config';
import { AuthError } from '@/lib/auth/errors';
import { authErrorResponse } from '@/lib/auth/route';
import { clearSessionCookies, isSameOriginJson } from '@/lib/auth/session';

export async function POST(req: NextRequest) {
  if (!isSameOriginJson(req)) {
    return authErrorResponse(
      new AuthError('FORBIDDEN', { message: 'Cross-site request refused.' })
    );
  }
  const accessToken = req.cookies.get(ACCESS_COOKIE)?.value;
  if (accessToken) {
    try {
      await getAuthAdapter().logout(accessToken);
    } catch (e) {
      // The cookies go anyway; the backend session ends with its own expiry.
      console.error('logout: backend call failed', e);
    }
  }
  const res = new NextResponse(null, { status: 204 });
  clearSessionCookies(res);
  return res;
}
