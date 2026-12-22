// POST /api/location/refresh -> asks the backend again for the kept location (new visit, store opened).
import { NextResponse } from 'next/server';
import { actionRoute } from '@/lib/api/json-route';
import { LOCATION_COOKIE, parseLocation, setLocationCookie } from '@/lib/location/cookies';
import { recheckLocation } from '@/lib/location/current-location';

export const POST = actionRoute(async (req) => {
  const kept = parseLocation(req.cookies.get(LOCATION_COOKIE)?.value);
  if (!kept) return NextResponse.json({ location: null });
  const location = await recheckLocation(kept);
  const res = NextResponse.json({ location });
  setLocationCookie(res, location);
  return res;
});
