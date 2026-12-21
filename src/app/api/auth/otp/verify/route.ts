// POST /api/auth/otp/verify  { phone, code, googleLinkToken? } -> signs in, sets httpOnly cookies.
import { NextResponse } from 'next/server';
import { verifyOtpSchema } from '@/features/auth/schemas/otp';
import { getAuthAdapter } from '@/lib/auth/adapters';
import { jsonAuthRoute } from '@/lib/auth/route';
import { setSessionCookies } from '@/lib/auth/session';

export const POST = jsonAuthRoute(verifyOtpSchema, async ({ phone, code, googleLinkToken }) => {
  const result = await getAuthAdapter().verifyOtp(phone, code, googleLinkToken);
  const res = NextResponse.json({ user: result.user, isNewCustomer: result.isNewCustomer });
  setSessionCookies(res, result.tokens);
  return res;
});
