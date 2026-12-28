// GET /api/shop/prices?size=<id>&size=<id> -> prices of the sizes of one product, for the size sheet.
import type { NextRequest } from 'next/server';
import { readRoute } from '@/lib/api/json-route';
import { ApiError } from '@/lib/api/errors';
import { getChosenLocation } from '@/lib/location/current-location';
import { getPrices } from '@/lib/prices/adapters';
import { MAX_SIZES } from '@/lib/prices/price-book';

const ID = /^[0-9a-z]{26}$/i;

export const GET = readRoute(async (req: NextRequest) => {
  const sizes = [...new Set(req.nextUrl.searchParams.getAll('size'))];
  if (sizes.length === 0 || sizes.length > MAX_SIZES || !sizes.every((id) => ID.test(id))) {
    throw new ApiError('VALIDATION_FAILED');
  }
  const point = (await getChosenLocation())?.point ?? null;
  return { prices: await getPrices().list(sizes, point) };
});
