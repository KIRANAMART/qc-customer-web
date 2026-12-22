// POST /api/places/details { id, session } -> position and address of a chosen search result.
import { NextResponse } from 'next/server';
import { placeDetailsSchema } from '@/features/location/schemas/place-search';
import { jsonRoute } from '@/lib/api/json-route';
import { getPlacesProvider } from '@/lib/places';
import { limitByIp, placeLookupLimiter } from '@/lib/security/rate-limit';

export const POST = jsonRoute(placeDetailsSchema, async ({ id, session }, req) => {
  limitByIp(placeLookupLimiter, req.headers);
  return NextResponse.json(await getPlacesProvider().details(id, session));
});
