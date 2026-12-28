// Finds the price of a size and seller in the answer of the backend (KAN-448).
import type { GeoPoint } from '@/lib/location/types';
import type { OfferPrice, PackSizePrices, PriceAdapter } from './types';

/** Most sizes the backend answers in one call. */
export const MAX_SIZES = 100;

export type PriceBook = (packSizeId: string, listingId: string | null) => OfferPrice | null;

/** Our own store has no listing id. */
const key = (packSizeId: string, listingId: string | null) => `${packSizeId} ${listingId ?? ''}`;

export function priceBook(answer: PackSizePrices[]): PriceBook {
  const prices = new Map(
    answer.flatMap(({ pack_size_id, sellers }) =>
      sellers.map((seller) => [key(pack_size_id, seller.listing_id), seller] as const)
    )
  );
  return (packSizeId, listingId) => prices.get(key(packSizeId, listingId)) ?? null;
}

/** Without prices the page still works, so a failure is an empty book and not an error page. */
export async function loadPriceBook(
  prices: PriceAdapter,
  packSizeIds: string[],
  point: GeoPoint | null
): Promise<PriceBook> {
  const ids = [...new Set(packSizeIds)];
  const steps = Array.from({ length: Math.ceil(ids.length / MAX_SIZES) }, (_, i) =>
    ids.slice(i * MAX_SIZES, (i + 1) * MAX_SIZES)
  );
  try {
    return priceBook((await Promise.all(steps.map((step) => prices.list(step, point)))).flat());
  } catch (error) {
    console.error('prices could not be loaded', error);
    return priceBook([]);
  }
}
