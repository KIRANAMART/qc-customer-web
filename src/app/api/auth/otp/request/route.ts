// POST /api/auth/otp/request  { phone } -> sends a 6 digit SMS code (KAN-168).
import { NextResponse } from 'next/server';
import { requestOtpSchema } from '@/features/auth/schemas/phone';
import { getAuthAdapter } from '@/lib/auth/adapters';
import { jsonAuthRoute } from '@/lib/auth/route';

export const POST = jsonAuthRoute(requestOtpSchema, async ({ phone }) => {
  const sent = await getAuthAdapter().requestOtp(phone);
  return NextResponse.json(sent);
});
