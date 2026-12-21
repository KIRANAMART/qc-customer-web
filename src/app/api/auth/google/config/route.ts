// GET /api/auth/google/config -> { clientId } (KAN-174). The browser needs the Google OAuth client id
// to show Google's button; it is read here at runtime (env GOOGLE_CLIENT_ID) instead of being baked
// into the build, so one image serves dev, staging and prod. null = Google sign-in is off.
import { NextResponse } from 'next/server';
import { googleClientId } from '@/lib/google/config';

export const dynamic = 'force-dynamic';

export function GET() {
  return NextResponse.json(
    { clientId: googleClientId() },
    { headers: { 'Cache-Control': 'public, max-age=300' } }
  );
}
