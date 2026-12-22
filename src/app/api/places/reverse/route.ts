// POST /api/places/reverse { latitude, longitude } -> { place } of a point, null when it has no name.
import { NextResponse } from 'next/server';
import { jsonRoute } from '@/lib/api/json-route';
import { pointSchema } from '@/lib/location/schemas';
import { getPlacesProvider } from '@/lib/places';
import { limitByIp, placeLookupLimiter } from '@/lib/security/rate-limit';

export const POST = jsonRoute(pointSchema, async (point, req) => {
  limitByIp(placeLookupLimiter, req.headers);
  return NextResponse.json({ place: await getPlacesProvider().reverse(point) });
});
