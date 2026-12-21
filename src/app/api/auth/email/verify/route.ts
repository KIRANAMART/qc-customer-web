// POST /api/auth/email/verify  { token } -> confirms the email from the link.
import { NextResponse } from 'next/server';
import { linkTokenSchema } from '@/features/auth/schemas/link-token';
import { getAuthAdapter } from '@/lib/auth/adapters';
import { jsonAuthRoute } from '@/lib/auth/route';

export const POST = jsonAuthRoute(linkTokenSchema, async ({ token }) => {
  await getAuthAdapter().verifyEmail(token);
  return new NextResponse(null, { status: 204 });
});
