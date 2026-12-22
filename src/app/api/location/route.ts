// POST /api/location { point, place } -> checks delivery and keeps the place as the delivery location.
import { NextResponse } from 'next/server';
import { jsonRoute } from '@/lib/api/json-route';
import { clearBrowseCookie, setLocationCookie } from '@/lib/location/cookies';
import { getDeliveryChecker } from '@/lib/location/delivery';
import { setLocationSchema } from '@/lib/location/schemas';
import type { ChosenLocation } from '@/lib/location/types';

export const POST = jsonRoute(setLocationSchema, async ({ point, place }) => {
  const location: ChosenLocation = {
    point,
    place,
    address: null,
    delivery: await getDeliveryChecker().check(point),
    checkedAt: new Date().toISOString()
  };
  const res = NextResponse.json({ location });
  setLocationCookie(res, location);
  clearBrowseCookie(res);
  return res;
});
