// The start of the checkout (KAN-452): the backend keeps the bill the customer sees for 10 minutes and
// names it by an id. The checkout and the order send only this id, never an amount.
import { ApiError } from '@/lib/api/errors';
import type { KeptPrices, QuoteContext } from '@/lib/bill/types';
import { getCart } from './adapters';
import { couponCodeOfCart } from './coupon-cookie';
import { quoteCart } from './quote-cart';

/** `toPayPaise` is the amount on the button that was tapped. Nobody starts a checkout with a higher one. */
export async function keepPrices(toPayPaise: number, context: QuoteContext): Promise<KeptPrices> {
  const [cart, code] = await Promise.all([getCart().current(), couponCodeOfCart()]);
  if (cart.lines.length === 0) throw new ApiError('CART_NOT_READY');
  const { bill, changes, kept } = await quoteCart(cart, code, context, { keepPrices: true });
  if (!kept) {
    throw new ApiError('CART_NOT_READY', { message: "This cart can't be ordered now." });
  }
  // The amount also catches what is no changed price, like a coupon that just ended.
  if (changes?.needs_yes || bill.to_pay_paise > toPayPaise) {
    throw new ApiError('PRICES_CHANGED', { message: 'The bill is higher now.' });
  }
  return { quoteId: kept.id, expiresAt: kept.expires_at };
}
