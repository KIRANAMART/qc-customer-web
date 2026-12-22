// Server-side session helpers (KAN-168). Cookies are httpOnly, so JavaScript in the browser can
// never read the tokens (nothing goes to localStorage).
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import type { NextRequest, NextResponse } from 'next/server';
import { cache } from 'react';
import { signInRequired } from '@/lib/api/errors';
import { getAuthAdapter } from './adapters';
import { ACCESS_COOKIE, REFRESH_COOKIE, REFRESH_COOKIE_PATH, SESSION_FLAG_COOKIE } from './config';
import type { AuthTokens, CustomerUser } from './types';

const baseCookie = {
  httpOnly: true,
  // Browsers accept Secure cookies on http://localhost, so this stays on everywhere.
  secure: true,
  sameSite: 'lax' as const
};

export function setSessionCookies(res: NextResponse, tokens: AuthTokens): void {
  const now = Math.floor(Date.now() / 1000);
  const refreshMaxAge = Math.max(0, tokens.refreshExpiresAt - now);
  res.cookies.set(ACCESS_COOKIE, tokens.accessToken, {
    ...baseCookie,
    path: '/',
    maxAge: Math.max(0, tokens.accessExpiresAt - now)
  });
  res.cookies.set(REFRESH_COOKIE, tokens.refreshToken, {
    ...baseCookie,
    path: REFRESH_COOKIE_PATH,
    maxAge: refreshMaxAge
  });
  res.cookies.set(SESSION_FLAG_COOKIE, '1', { ...baseCookie, path: '/', maxAge: refreshMaxAge });
}

export function clearSessionCookies(res: NextResponse): void {
  res.cookies.set(ACCESS_COOKIE, '', { ...baseCookie, path: '/', maxAge: 0 });
  res.cookies.set(REFRESH_COOKIE, '', { ...baseCookie, path: REFRESH_COOKIE_PATH, maxAge: 0 });
  res.cookies.set(SESSION_FLAG_COOKIE, '', { ...baseCookie, path: '/', maxAge: 0 });
}

/** The signed-in customer for server components, or null (guest). Asked once per page request. */
export const getCurrentCustomer = cache(async (): Promise<CustomerUser | null> => {
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  if (!token) return null;
  try {
    return await getAuthAdapter().me(token);
  } catch {
    // Backend down: shop pages still render for a guest.
    return null;
  }
});

/** Route handlers outside login (KAN-266): the access token, or a 401. */
export async function requireAccessToken(): Promise<string> {
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  if (!token) throw signInRequired();
  return token;
}

/** Route handlers that also need to know who it is. */
export async function requireSession(): Promise<{ accessToken: string; customer: CustomerUser }> {
  const accessToken = await requireAccessToken();
  const customer = await getAuthAdapter().me(accessToken);
  if (!customer) throw signInRequired();
  return { accessToken, customer };
}

/** Account pages: the customer, or a redirect to /login?next=<this page>. */
export async function requireCustomer(path: string): Promise<CustomerUser> {
  const customer = await getCurrentCustomer();
  if (!customer) redirect(`/login?next=${encodeURIComponent(path)}`);
  return customer;
}

/**
 * Basic CSRF guard for state-changing auth endpoints: the request must come from this origin and
 * carry JSON (a cross-site HTML form can do neither). The Origin is compared with the host the
 * browser used (Host, or X-Forwarded-Host behind an ingress), not req.nextUrl: in Docker Next
 * sees http://0.0.0.0:3000 (same rule as qc-admin-web).
 */
export function isSameOriginJson(req: NextRequest): boolean {
  const contentType = req.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) return false;
  const origin = req.headers.get('origin');
  const forwarded = req.headers.get('x-forwarded-host')?.split(',')[0]?.trim();
  const host = forwarded || req.headers.get('host');
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
