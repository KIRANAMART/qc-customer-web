// POST /api/location/use-address { addressId } -> a saved address becomes the delivery location.
import { NextResponse } from 'next/server';
import { jsonRoute } from '@/lib/api/json-route';
import { getAddressBook } from '@/lib/addresses/adapters';
import { locationOf } from '@/lib/addresses/chosen-address';
import { requireSession } from '@/lib/auth/session';
import { clearBrowseCookie, setLocationCookie } from '@/lib/location/cookies';
import { chooseAddressSchema } from '@/lib/location/schemas';

export const POST = jsonRoute(chooseAddressSchema, async ({ addressId }) => {
  const session = await requireSession();
  const address = await getAddressBook().use(session.accessToken, addressId);
  const location = locationOf(address, session.customer.id);
  const res = NextResponse.json({ location });
  setLocationCookie(res, location);
  clearBrowseCookie(res);
  return res;
});
