// POST /api/service-requests { phone } -> "Notify me" for the location in the cookie.
// Place and consent text come from the server, so the request always says what the page showed.
import { NextResponse } from 'next/server';
import { notifySchema } from '@/features/location/schemas/notify';
import { ApiError } from '@/lib/api/errors';
import { jsonRoute } from '@/lib/api/json-route';
import { ACCESS_COOKIE } from '@/lib/auth/config';
import {
  LOCATION_COOKIE,
  NOTIFY_COOKIE,
  addNotifiedCookie,
  parseLocation
} from '@/lib/location/cookies';
import { getServiceRequests } from '@/lib/service-requests';
import { NOTIFY_CONSENT } from '@/lib/service-requests/consent';

export const POST = jsonRoute(notifySchema, async ({ phone }, req) => {
  const location = parseLocation(req.cookies.get(LOCATION_COOKIE)?.value);
  if (!location?.place.pincode) {
    throw new ApiError('VALIDATION_FAILED', { message: 'Choose a place with a pincode first.' });
  }
  const { area, city, pincode } = location.place;
  const result = await getServiceRequests().create(
    { phone, point: location.point, area, city, pincode, consentText: NOTIFY_CONSENT },
    req.cookies.get(ACCESS_COOKIE)?.value ?? null
  );
  const res = NextResponse.json(result);
  addNotifiedCookie(res, req.cookies.get(NOTIFY_COOKIE)?.value, pincode);
  return res;
});
