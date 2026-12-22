// POST /api/location/restore -> signed in on a device without a location: the last used address,
// else the default one, becomes the location. { location: null } when there is no address.
import { NextResponse } from 'next/server';
import { actionRoute } from '@/lib/api/json-route';
import { getAddressBook } from '@/lib/addresses/adapters';
import { locationOf, preferredAddress } from '@/lib/addresses/chosen-address';
import { requireSession } from '@/lib/auth/session';
import { setLocationCookie } from '@/lib/location/cookies';

export const POST = actionRoute(async () => {
  const session = await requireSession();
  const { addresses } = await getAddressBook().list(session.accessToken);
  const address = preferredAddress(addresses);
  if (!address) return NextResponse.json({ location: null });
  const location = locationOf(address, session.customer.id);
  const res = NextResponse.json({ location });
  setLocationCookie(res, location);
  return res;
});
