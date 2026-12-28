import type { BillView } from '@/lib/bill/types';
import { rupeesAndPaise } from '@/lib/shop/money';

/** "You save ₹94.00" and where it comes from. Free delivery is not counted. */
export function SavingBox({
  saving,
  coupon
}: {
  saving: NonNullable<BillView['saving']>;
  coupon: BillView['coupon'];
}) {
  const from = [
    saving.offMrpPaise !== null && `${rupeesAndPaise(saving.offMrpPaise)} off MRP`,
    coupon && `${rupeesAndPaise(coupon.discountPaise)} with ${coupon.code}`
  ].filter(Boolean);
  return (
    <p className='bg-primary/10 text-primary flex flex-col rounded-lg px-3 py-2 text-sm'>
      <strong>You save {rupeesAndPaise(saving.paise)}</strong>
      <span>{from.join(' and ')}</span>
    </p>
  );
}
