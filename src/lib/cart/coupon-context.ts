// For route handlers: this cart, this place, this customer. The item total never comes from the browser.
import { optionalAccessToken } from '@/lib/auth/session';
import type { CouponContext } from '@/lib/coupons/types';
import { getChosenLocation } from '@/lib/location/current-location';
import { getCart } from './adapters';

export async function couponContext(): Promise<CouponContext> {
  const accessToken = await optionalAccessToken();
  const [cart, location] = await Promise.all([getCart().current(), getChosenLocation()]);
  return { itemTotalPaise: cart.itemTotalPaise, point: location?.point ?? null, accessToken };
}
