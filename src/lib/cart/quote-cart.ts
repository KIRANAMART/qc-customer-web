// The quote of a cart, asked with what the customer saw last.
import { isApiError } from '@/lib/api/errors';
import { getQuotes } from '@/lib/bill/adapters';
import type { Quote, QuoteContext } from '@/lib/bill/types';
import type { Cart } from './types';

export async function quoteCart(
  cart: Cart,
  couponCode: string | null,
  context: QuoteContext,
  { keepPrices = false } = {}
): Promise<Quote> {
  const ask = (code: string | null) =>
    getQuotes().quote(
      {
        items: cart.lines.map(({ packSizeId, listingId, quantity, seenPricePaise }) => ({
          packSizeId,
          listingId,
          quantity,
          seenPricePaise
        })),
        couponCode: code,
        seenFees: cart.seenFees,
        keepPrices
      },
      context
    );
  try {
    return await ask(couponCode);
  } catch (error) {
    // Too many wrong codes were typed: the bill must not wait for that.
    if (couponCode !== null && isApiError(error, 'COUPON_TOO_MANY_TRIES')) return ask(null);
    throw error;
  }
}
