// GET  /api/addresses  -> { addresses, limit } of the signed-in customer
// POST /api/addresses  -> saves one
import { NextResponse } from 'next/server';
import { saveAddressSchema } from '@/features/addresses/schemas/address';
import { getAddressBook } from '@/lib/addresses/adapters';
import { apiErrorResponse, jsonRoute } from '@/lib/api/json-route';
import { requireAccessToken } from '@/lib/auth/session';

export async function GET() {
  try {
    const token = await requireAccessToken();
    return NextResponse.json(await getAddressBook().list(token));
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export const POST = jsonRoute(saveAddressSchema, async (input) => {
  const token = await requireAccessToken();
  const address = await getAddressBook().create(token, input);
  return NextResponse.json({ address }, { status: 201 });
});
