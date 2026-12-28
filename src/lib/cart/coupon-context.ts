// For route handlers: this cart, this place, this customer. The item total never comes from the browser.
import type { CouponContext } from '@/lib/coupons/types';
import { getCart } from './adapters';
import { quoteCart } from './quote-cart';
import { requestContext } from './request-context';

export async function couponContext(): Promise<CouponContext> {
  const context = await requestContext();
  const cart = await getCart().current();
  if (cart.lines.length === 0) return { ...context, itemTotalPaise: 0 };
  const { bill } = await quoteCart(cart, null, context);
  return { ...context, itemTotalPaise: bill.item_total_paise };
}
