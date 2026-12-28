// GET /api/cart/coupons -> the coupons for this cart, first the ones that work now.
import { readRoute } from '@/lib/api/json-route';
import { couponContext } from '@/lib/cart/coupon-context';
import { getCoupons } from '@/lib/coupons/adapters';

export const GET = readRoute(async () => ({
  coupons: await getCoupons().list(await couponContext())
}));
