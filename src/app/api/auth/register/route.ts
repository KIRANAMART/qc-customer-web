// POST /api/auth/register  { name, email, password } -> account + confirm link by email (24 h).
import { NextResponse } from 'next/server';
import { registerSchema } from '@/features/auth/schemas/register';
import { getAuthAdapter } from '@/lib/auth/adapters';
import { jsonAuthRoute } from '@/lib/auth/route';

export const POST = jsonAuthRoute(registerSchema, async (input) => {
  await getAuthAdapter().register(input);
  return NextResponse.json({ email: input.email }, { status: 201 });
});
