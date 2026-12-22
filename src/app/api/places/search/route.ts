// POST /api/places/search { query, session } -> up to 5 places, those near the kept location first.
import { NextResponse } from 'next/server';
import { placeSearchSchema } from '@/features/location/schemas/place-search';
import { jsonRoute } from '@/lib/api/json-route';
import { LOCATION_COOKIE, parseLocation } from '@/lib/location/cookies';
import { getPlacesProvider } from '@/lib/places';
import { limitByIp, placeSearchLimiter } from '@/lib/security/rate-limit';

export const POST = jsonRoute(placeSearchSchema, async ({ query, session }, req) => {
  limitByIp(placeSearchLimiter, req.headers);
  const near = parseLocation(req.cookies.get(LOCATION_COOKIE)?.value)?.point ?? null;
  return NextResponse.json(await getPlacesProvider().search(query, { near, session }));
});
