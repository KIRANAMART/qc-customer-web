// POST /api/addresses/{id}/make-default
import { NextResponse } from 'next/server';
import { getAddressBook } from '@/lib/addresses/adapters';
import { actionRoute } from '@/lib/api/json-route';
import { requireAccessToken } from '@/lib/auth/session';

type Context = { params: Promise<{ id: string }> };

export const POST = actionRoute<Context>(async (_req, { params }) => {
  const { id } = await params;
  const token = await requireAccessToken();
  return NextResponse.json({ address: await getAddressBook().makeDefault(token, id) });
});
