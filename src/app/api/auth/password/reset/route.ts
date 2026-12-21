// POST /api/auth/password/reset  { token, password } -> new password; the backend signs out all devices.
import { NextResponse } from 'next/server';
import { resetPasswordSchema } from '@/features/auth/schemas/reset-password';
import { getAuthAdapter } from '@/lib/auth/adapters';
import { jsonAuthRoute } from '@/lib/auth/route';
import { clearSessionCookies } from '@/lib/auth/session';

export const POST = jsonAuthRoute(resetPasswordSchema, async ({ token, password }) => {
  await getAuthAdapter().resetPassword(token, password);
  const res = new NextResponse(null, { status: 204 });
  clearSessionCookies(res);
  return res;
});
