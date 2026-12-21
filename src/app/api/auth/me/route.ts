// GET /api/auth/me    -> the signed-in customer (401 for a guest)
// PATCH /api/auth/me  { name, email? } -> complete profile (W5.4)
import { NextResponse, type NextRequest } from 'next/server';
import { profileSchema } from '@/features/auth/schemas/profile';
import { getAuthAdapter } from '@/lib/auth/adapters';
import { ACCESS_COOKIE } from '@/lib/auth/config';
import { AuthError } from '@/lib/auth/errors';
import { authErrorResponse, jsonAuthRoute } from '@/lib/auth/route';

const signedOut = () => new AuthError('UNAUTHENTICATED', { message: 'Sign in to continue.' });

export async function GET(req: NextRequest) {
  const accessToken = req.cookies.get(ACCESS_COOKIE)?.value;
  try {
    const user = accessToken ? await getAuthAdapter().me(accessToken) : null;
    return user ? NextResponse.json({ user }) : authErrorResponse(signedOut());
  } catch (e) {
    return authErrorResponse(e);
  }
}

export const PATCH = jsonAuthRoute(profileSchema, async (input, req) => {
  const accessToken = req.cookies.get(ACCESS_COOKIE)?.value;
  if (!accessToken) throw signedOut();
  const user = await getAuthAdapter().updateProfile(accessToken, input);
  return NextResponse.json({ user });
});
