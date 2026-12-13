// Next.js 16 "proxy" (the old middleware.ts). Runs before every page and /api request.
// - X-Request-Id: kept from the caller or generated, passed on to route handlers and returned,
//   so one id can be followed through logs and later to the backend (same as qc-admin-web).
// - Security headers (src/lib/security/headers.ts).
// No login checks yet: shopping pages are public; account pages come with the auth ticket.
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { requestIdFrom, securityHeaders } from '@/lib/security/headers';

export function proxy(req: NextRequest) {
  const requestId = requestIdFrom(req.headers);
  const headers = new Headers(req.headers);
  headers.set('x-request-id', requestId);

  const res = NextResponse.next({ request: { headers } });
  res.headers.set('X-Request-Id', requestId);
  for (const [name, value] of Object.entries(securityHeaders())) res.headers.set(name, value);
  return res;
}

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|txt|xml|webmanifest)).*)'
  ]
};
