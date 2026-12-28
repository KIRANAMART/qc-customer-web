import { createHash } from 'node:crypto';
import type { Quote } from '@/lib/bill/types';
import type { Cart, SeenPrices } from './types';

/** The lines of a quote come in the order of the cart. What nobody sells now keeps its last price. */
export function seenPrices(cart: Cart, quote: Quote): SeenPrices {
  const prices = cart.lines.flatMap(({ id }, n) => {
    const line = quote.lines[n];
    return line && line.total_paise > 0 && line.price_paise !== null
      ? [[id, line.price_paise] as const]
      : [];
  });
  return { prices: Object.fromEntries(prices), fees: quote.fees };
}

/**
 * A short name for these prices and fees. "OK, use the new price" sends it back: when it is not the one
 * of now, the prices changed again and the answer does not count.
 */
export const stampOf = (seen: SeenPrices): string =>
  createHash('sha256').update(JSON.stringify(seen)).digest('base64url').slice(0, 22);
