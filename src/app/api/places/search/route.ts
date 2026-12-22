// POST /api/places/search { query } -> up to 5 places. The provider (and later its key) stays here.
import { NextResponse } from 'next/server';
import { placeSearchSchema } from '@/features/location/schemas/place-search';
import { jsonRoute } from '@/lib/api/json-route';
import { getPlacesProvider } from '@/lib/places';

export const POST = jsonRoute(placeSearchSchema, async ({ query }) =>
  NextResponse.json(await getPlacesProvider().search(query))
);
