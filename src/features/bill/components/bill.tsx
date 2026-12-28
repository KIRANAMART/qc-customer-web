import type { BillView } from '@/lib/bill/types';
import { rupees, rupeesAndPaise } from '@/lib/shop/money';
import { AmountLine } from './amount-line';
import { SavingBox } from './saving-box';

/**
 * The lines of a bill (PRC-W4.2), always in this order; for the cart, the checkout and the order page.
 * Every amount comes ready from the server, nothing is added up here.
 */
export function Bill({ bill, deliveryNote }: { bill: BillView; deliveryNote?: string | null }) {
  const { coupon, smallCart, handlingPaise, mrpTotalPaise } = bill;
  return (
    <>
      <dl className='flex flex-col gap-2.5 text-sm'>
        <AmountLine name='Item total'>
          {mrpTotalPaise !== null && (
            <s className='text-muted-foreground mr-1.5'>
              <span className='sr-only'>MRP </span>
              {rupeesAndPaise(mrpTotalPaise)}
            </s>
          )}
          {rupeesAndPaise(bill.itemTotalPaise)}
        </AmountLine>
        {coupon && (
          <AmountLine name={`Coupon ${coupon.code}`} className='text-primary font-semibold'>
            - {rupeesAndPaise(coupon.discountPaise)}
          </AmountLine>
        )}
        <AmountLine name='Delivery fee' note={deliveryNote}>
          {bill.deliveryFeePaise > 0 ? (
            rupeesAndPaise(bill.deliveryFeePaise)
          ) : (
            <strong className='text-primary'>Free</strong>
          )}
        </AmountLine>
        {smallCart && (
          <AmountLine
            name='Small cart fee'
            note={
              smallCart.belowPaise === null
                ? null
                : `For orders below ${rupees(smallCart.belowPaise)}`
            }
          >
            {rupeesAndPaise(smallCart.feePaise)}
          </AmountLine>
        )}
        {handlingPaise !== null && (
          <AmountLine name='Handling fee'>{rupeesAndPaise(handlingPaise)}</AmountLine>
        )}
        <AmountLine name='To pay' note='All taxes included' className='border-t pt-2.5 font-bold'>
          <span className='text-base'>{rupeesAndPaise(bill.toPayPaise)}</span>
        </AmountLine>
      </dl>
      {bill.saving && <SavingBox saving={bill.saving} coupon={coupon} />}
    </>
  );
}
