// Next.js 16 "proxy" (the old middleware.ts). Runs before every page and /api request.
// - X-Request-Id: kept from the caller or generated, passed on to route handlers and returned,
//   so one id can be followed through logs and later to the backend (same as qc-admin-web).
// - Security headers (src/lib/security/headers.ts).
// - Customer session (KAN-168): account pages need a signed-in customer (else /login?next=),
//   an expired 15 min access token is refreshed first, account and login pages get X-Robots-Tag.
//   The page itself checks the token with the backend again (requireCustomer).
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { ACCESS_COOKIE, REFRESH_PAUSED_COOKIE, SESSION_FLAG_COOKIE } from '@/lib/auth/config';
import { authRedirectFor, isNoindexPath } from '@/lib/auth/guard';
import { requestIdFrom, securityHeaders } from '@/lib/security/headers';

export function proxy(req: NextRequest) {
  const requestId = requestIdFrom(req.headers);
  const { pathname, search } = req.nextUrl;

  const location = authRedirectFor({
    pathname,
    search,
    method: req.method,
    hasAccessToken: req.cookies.has(ACCESS_COOKIE),
    hasSessionFlag: req.cookies.has(SESSION_FLAG_COOKIE),
    refreshPaused: req.cookies.has(REFRESH_PAUSED_COOKIE)
  });

  let res: NextResponse;
  if (location) {
    res = NextResponse.redirect(browserUrl(req, location), 307);
  } else {
    const headers = new Headers(req.headers);
    headers.set('x-request-id', requestId);
    res = NextResponse.next({ request: { headers } });
  }

  res.headers.set('X-Request-Id', requestId);
  for (const [name, value] of Object.entries(securityHeaders())) res.headers.set(name, value);
  if (isNoindexPath(pathname)) res.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return res;
}

/**
 * Absolute URL on the host the browser used (proxy redirects must be absolute). Built from
 * Host / X-Forwarded-Host + X-Forwarded-Proto: inside Docker req.url is http://0.0.0.0:3000.
 */
function browserUrl(req: NextRequest, path: string): URL {
  const host =
    req.headers.get('x-forwarded-host')?.split(',')[0]?.trim() || req.headers.get('host');
  const proto =
    req.headers.get('x-forwarded-proto')?.split(',')[0]?.trim() ||
    req.nextUrl.protocol.replace(':', '');
  return new URL(path, host ? `${proto}://${host}` : req.url);
}

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|txt|xml|webmanifest)).*)'
  ]
};
