// PATCH  /api/addresses/{id}  -> saves every field of the form
// DELETE /api/addresses/{id}
// When it is the current delivery location, the header follows the change.
import { NextResponse } from 'next/server';
import { saveAddressSchema } from '@/features/addresses/schemas/address';
import { getAddressBook } from '@/lib/addresses/adapters';
import { locationOf } from '@/lib/addresses/chosen-address';
import { actionRoute, jsonRoute } from '@/lib/api/json-route';
import { requireAccessToken } from '@/lib/auth/session';
import { LOCATION_COOKIE, parseLocation, setLocationCookie } from '@/lib/location/cookies';

type Context = { params: Promise<{ id: string }> };

export const PATCH = jsonRoute<typeof saveAddressSchema, Context>(
  saveAddressSchema,
  async (input, req, { params }) => {
    const { id } = await params;
    const token = await requireAccessToken();
    const address = await getAddressBook().update(token, id, input);
    const res = NextResponse.json({ address });
    const current = parseLocation(req.cookies.get(LOCATION_COOKIE)?.value);
    if (current?.address?.id === id) {
      setLocationCookie(res, locationOf(address, current.address.customerId));
    }
    return res;
  }
);

export const DELETE = actionRoute<Context>(async (req, { params }) => {
  const { id } = await params;
  const token = await requireAccessToken();
  await getAddressBook().remove(token, id);
  const res = new NextResponse(null, { status: 204 });
  const current = parseLocation(req.cookies.get(LOCATION_COOKIE)?.value);
  // We still deliver to the same place, it only has no name any more.
  if (current?.address?.id === id) setLocationCookie(res, { ...current, address: null });
  return res;
});
