// POST /api/auth/email/resend  { email } -> sends the confirm link again (always 202, no account hints).
import { NextResponse } from 'next/server';
import { emailOnlySchema } from '@/features/auth/schemas/email';
import { getAuthAdapter } from '@/lib/auth/adapters';
import { jsonAuthRoute } from '@/lib/auth/route';

export const POST = jsonAuthRoute(emailOnlySchema, async ({ email }) => {
  await getAuthAdapter().resendVerification(email);
  return new NextResponse(null, { status: 202 });
});
