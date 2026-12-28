// POST /api/cart/checkout {toPayPaise} -> {quoteId, expiresAt}: the bill is kept for the checkout (KAN-452).
// 409 PRICES_CHANGED when the customer would pay more than they saw, 409 CART_NOT_READY when something
// can't be ordered any more.
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { jsonRoute } from '@/lib/api/json-route';
import { keepPrices } from '@/lib/cart/keep-prices';
import { requestContext } from '@/lib/cart/request-context';

export const POST = jsonRoute(
  z.object({ toPayPaise: z.number().int().min(0) }),
  async ({ toPayPaise }) => NextResponse.json(await keepPrices(toPayPaise, await requestContext()))
);
