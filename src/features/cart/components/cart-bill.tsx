import type { CouponInCart } from '@/lib/coupons/types';
import { rupees } from '@/lib/shop/money';

/**
 * Item total and the line of the coupon, both from the server. Fees and the amount to pay come from
 * the bill of the backend with KAN-448; nothing is added up here.
 */
export function CartBill({
  itemTotalPaise,
  coupon
}: {
  itemTotalPaise: number;
  coupon: CouponInCart;
}) {
  return (
    <section aria-label='Bill' className='flex flex-col gap-2 rounded-xl border p-3.5'>
      <h2 className='font-bold'>Bill</h2>
      <dl className='flex flex-col gap-2 text-sm'>
        <div className='flex justify-between gap-3'>
          <dt>Item total</dt>
          <dd>{rupees(itemTotalPaise)}</dd>
        </div>
        {coupon.kind === 'used' && (
          <div className='text-primary flex justify-between gap-3 font-semibold'>
            <dt>Coupon {coupon.code}</dt>
            <dd>- {rupees(coupon.savingPaise)}</dd>
          </div>
        )}
      </dl>
    </section>
  );
}
