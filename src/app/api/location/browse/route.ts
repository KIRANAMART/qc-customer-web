// POST /api/location/browse -> "Look around the shop anyway", until the browser is closed.
import { NextResponse } from 'next/server';
import { actionRoute } from '@/lib/api/json-route';
import { setBrowseCookie } from '@/lib/location/cookies';

export const POST = actionRoute(async () => {
  const res = new NextResponse(null, { status: 204 });
  setBrowseCookie(res);
  return res;
});
