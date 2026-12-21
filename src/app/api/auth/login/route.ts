// POST /api/auth/login  { email, password } -> signs in, sets httpOnly cookies.
import { NextResponse } from 'next/server';
import { emailLoginSchema } from '@/features/auth/schemas/email-login';
import { getAuthAdapter } from '@/lib/auth/adapters';
import { jsonAuthRoute } from '@/lib/auth/route';
import { setSessionCookies } from '@/lib/auth/session';

export const POST = jsonAuthRoute(emailLoginSchema, async ({ email, password }) => {
  const result = await getAuthAdapter().login(email, password);
  const res = NextResponse.json({ user: result.user, isNewCustomer: result.isNewCustomer });
  setSessionCookies(res, result.tokens);
  return res;
});
