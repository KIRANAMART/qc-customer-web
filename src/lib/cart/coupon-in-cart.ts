// What the cart page shows for the coupon of the cart (KAN-447). The backend decides, every time.
import { getCoupons } from '@/lib/coupons/adapters';
import type { CouponCheck, CouponContext, CouponInCart } from '@/lib/coupons/types';

export function toCouponInCart(check: CouponCheck): CouponInCart {
  const { code, coupon, problem, saving_paise: savingPaise } = check;
  if (problem?.code === 'COUPON_MIN_ORDER' && coupon) {
    return { kind: 'waiting', code, coupon, missingPaise: problem.missing_paise ?? 0 };
  }
  if (problem) return { kind: 'taken_off', code, problem };
  return coupon ? { kind: 'used', code, coupon, savingPaise } : { kind: 'unknown', code };
}

export async function loadCouponInCart(
  code: string | null,
  context: CouponContext
): Promise<CouponInCart> {
  if (code === null) return { kind: 'none' };
  try {
    return toCouponInCart(await getCoupons().check(code, context));
  } catch (error) {
    console.error('coupon of the cart could not be checked', error);
    return { kind: 'unknown', code };
  }
}
