// The cart for the page, with its coupon checked again (KAN-447).
import { cookies } from 'next/headers';
import { ACCESS_COOKIE } from '@/lib/auth/config';
import type { CouponInCart } from '@/lib/coupons/types';
import { getChosenLocation } from '@/lib/location/current-location';
import { getCart } from './adapters';
import { couponCodeOfCart } from './coupon-cookie';
import { loadCouponInCart } from './coupon-in-cart';
import type { Cart } from './types';

export async function loadCartPage(): Promise<{ cart: Cart; coupon: CouponInCart }> {
  const [cart, location, code, jar] = await Promise.all([
    getCart().current(),
    getChosenLocation(),
    couponCodeOfCart(),
    cookies()
  ]);
  if (cart.lines.length === 0) return { cart, coupon: { kind: 'none' } };
  const coupon = await loadCouponInCart(code, {
    itemTotalPaise: cart.itemTotalPaise,
    point: location?.point ?? null,
    accessToken: jar.get(ACCESS_COOKIE)?.value ?? null
  });
  return { cart, coupon };
}
