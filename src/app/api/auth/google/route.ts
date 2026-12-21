// POST /api/auth/google  { idToken } -> signs in (200), or 202 phone_required with a link token:
// the customer then verifies a mobile by OTP and the token links Google to that account.
// The ID token comes from Google Identity Services (src/lib/google/identity-services.ts, KAN-174).
import { NextResponse } from 'next/server';
import { googleSignInSchema } from '@/features/auth/schemas/link-token';
import { getAuthAdapter } from '@/lib/auth/adapters';
import { jsonAuthRoute } from '@/lib/auth/route';
import { setSessionCookies } from '@/lib/auth/session';

export const POST = jsonAuthRoute(googleSignInSchema, async ({ idToken }) => {
  const result = await getAuthAdapter().google(idToken);
  if ('status' in result) return NextResponse.json(result, { status: 202 });
  const res = NextResponse.json({ user: result.user, isNewCustomer: result.isNewCustomer });
  setSessionCookies(res, result.tokens);
  return res;
});
