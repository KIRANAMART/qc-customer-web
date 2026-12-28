// PATCH /api/cart/lines/{line} {quantity} -> 0 takes the item out, the old number brings it back.
// The counters of the cart use it too (KAN-85).
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { jsonRoute } from '@/lib/api/json-route';
import { getCart } from '@/lib/cart/adapters';

const body = z.object({ quantity: z.number().int().min(0).max(99) });

export const PATCH = jsonRoute(
  body,
  async ({ quantity }, _req, { params }: { params: Promise<{ line: string }> }) => {
    await getCart().setQuantity((await params).line, quantity);
    return new NextResponse(null, { status: 204 });
  }
);
