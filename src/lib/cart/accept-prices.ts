// The customer said yes to the prices on the page, or saw lower ones that need no yes.
import { ApiError } from '@/lib/api/errors';
import type { QuoteContext } from '@/lib/bill/types';
import { getCart } from './adapters';
import { quoteCart } from './quote-cart';
import { seenPrices, stampOf } from './seen-prices';

/** `stamp` names the prices of the page. Prices of now that are other ones are never accepted. */
export async function acceptPrices(stamp: string, context: QuoteContext): Promise<void> {
  const cart = await getCart().current();
  const seen = seenPrices(cart, await quoteCart(cart, null, context));
  if (stampOf(seen) !== stamp) {
    throw new ApiError('PRICES_CHANGED', { message: 'The prices changed again.' });
  }
  await getCart().saveSeen(seen);
}
