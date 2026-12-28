// What the cart page shows for the coupon of the cart (KAN-447). The backend decides, every time.
import { getCoupons } from '@/lib/coupons/adapters';
import type { CouponCheck, CouponContext, CouponInCart, ShopCoupon } from '@/lib/coupons/types';
import type { Quote } from '@/lib/bill/types';

type Answer = Omit<CouponCheck, 'coupon'> & { coupon: ShopCoupon | null };

export function toCouponInCart(check: Answer): CouponInCart {
  const { code, coupon, problem, saving_paise: savingPaise } = check;
  if (problem?.code === 'COUPON_MIN_ORDER') {
    return {
      kind: 'waiting',
      code,
      coupon,
      missingPaise: problem.missing_paise ?? 0,
      minOrderPaise: problem.min_order_paise ?? 0
    };
  }
  if (problem) return { kind: 'taken_off', code, problem };
  return { kind: 'used', code, coupon, savingPaise };
}

/** What the coupon gives in words. The bill already says if it works, so a failure only costs a line. */
async function detailsOf(code: string, context: CouponContext): Promise<ShopCoupon | null> {
  try {
    return (await getCoupons().check(code, context)).coupon;
  } catch (error) {
    console.error('details of the coupon could not be loaded', error);
    return null;
  }
}

/** The coupon as the bill counts it, so both always say the same. */
export async function couponInCart(
  code: string | null,
  quote: Quote | null,
  context: Omit<CouponContext, 'itemTotalPaise'>
): Promise<CouponInCart> {
  if (code === null) return { kind: 'none' };
  if (!quote?.coupon) return { kind: 'unknown', code };
  const { problem, discount_paise: saving_paise, works } = quote.coupon;
  const stays = !problem || problem.code === 'COUPON_MIN_ORDER';
  const coupon = stays
    ? await detailsOf(code, { ...context, itemTotalPaise: quote.bill.item_total_paise })
    : null;
  return toCouponInCart({ code, works, problem, saving_paise, coupon });
}
