// POST /api/location/check { latitude, longitude } -> do we deliver there? Saves nothing.
// POST, so an exact position is never part of a URL or an access log.
import { NextResponse } from 'next/server';
import { jsonRoute } from '@/lib/api/json-route';
import { getDeliveryChecker } from '@/lib/location/delivery';
import { pointSchema } from '@/lib/location/schemas';

export const POST = jsonRoute(pointSchema, async (point) =>
  NextResponse.json({ delivery: await getDeliveryChecker().check(point) })
);
