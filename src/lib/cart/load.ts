// The cart for the page: its items, the bill of the backend (KAN-448) and the coupon as the bill has it.
import { cookies } from 'next/headers';
import { ACCESS_COOKIE } from '@/lib/auth/config';
import type { Quote } from '@/lib/bill/types';
import { getChosenLocation } from '@/lib/location/current-location';
import { getCart } from './adapters';
import { couponCodeOfCart } from './coupon-cookie';
import { couponInCart } from './coupon-in-cart';
import { lineView, quoteView } from './page-view';
import { quoteCart } from './quote-cart';
import type { CartPage } from './types';

export async function loadCartPage(): Promise<CartPage> {
  const [cart, location, code, jar] = await Promise.all([
    getCart().current(),
    getChosenLocation(),
    couponCodeOfCart(),
    cookies()
  ]);
  if (cart.lines.length === 0) return { lines: [], quote: null, coupon: { kind: 'none' } };
  const context = {
    point: location?.point ?? null,
    accessToken: jar.get(ACCESS_COOKIE)?.value ?? null
  };
  const quote = await quoteCart(cart, code, context).catch((error: unknown): Quote | null => {
    console.error('the bill could not be worked out', error);
    return null;
  });
  return {
    lines: cart.lines.map((line, n) => lineView(line, quote, n)),
    quote: quote && quoteView(cart, quote),
    coupon: await couponInCart(code, quote, context)
  };
}
