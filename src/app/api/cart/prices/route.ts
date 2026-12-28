// POST /api/cart/prices {stamp} -> the cart remembers the prices of the page as seen (KAN-448).
// 409 PRICES_CHANGED when they are not the prices of now any more.
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { jsonRoute } from '@/lib/api/json-route';
import { acceptPrices } from '@/lib/cart/accept-prices';
import { requestContext } from '@/lib/cart/request-context';

export const POST = jsonRoute(z.object({ stamp: z.string().max(64) }), async ({ stamp }) => {
  await acceptPrices(stamp, await requestContext());
  return new NextResponse(null, { status: 204 });
});
