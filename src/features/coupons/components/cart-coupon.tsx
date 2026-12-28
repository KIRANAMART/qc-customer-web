'use client';

import { useRef } from 'react';
import { useCartReload } from '@/features/cart/hooks/cart-reload';
import type { CouponInCart } from '@/lib/coupons/types';
import { useCouponList } from '../api/use-coupon-list';
import { useCartCoupon } from '../hooks/use-cart-coupon';
import { useCouponSheet } from '../hooks/use-coupon-sheet';
import { useTakenOffOnce } from '../hooks/use-taken-off-once';
import { CouponRow } from './coupon-row';
import { CouponSheet } from './coupon-sheet';
import { TakenOffBar } from './taken-off-bar';

/** Everything about coupons in the cart. `coupon` comes from the server with the page. */
export function CartCoupon({
  coupon,
  itemTotalPaise
}: {
  coupon: CouponInCart;
  itemTotalPaise: number | null;
}) {
  const { reload } = useCartReload();
  const box = useRef<HTMLElement>(null);
  const sheet = useCouponSheet();
  const list = useCouponList(itemTotalPaise);
  // The button that opened the sheet may be gone after a change, so the focus goes to the whole part.
  const cart = useCartCoupon(async () => {
    if (sheet.isOpen) await sheet.close();
    box.current?.focus();
  });
  useTakenOffOnce(coupon);
  const works = list.data?.filter((one) => one.works).length;
  return (
    <section
      ref={box}
      tabIndex={-1}
      aria-label='Coupon'
      className='flex flex-col gap-3 outline-none'
    >
      {coupon.kind === 'taken_off' && cart.changing === null && (
        <TakenOffBar
          code={coupon.code}
          problem={coupon.problem}
          works={works}
          onOpen={sheet.open}
        />
      )}
      <CouponRow
        coupon={coupon}
        changing={cart.changing}
        works={works}
        loading={list.isPending}
        busy={cart.busy}
        onOpen={sheet.open}
        onRemove={(code) => void cart.takeOff(code)}
        onRetry={() => reload()}
      />
      <CouponSheet
        open={sheet.isOpen}
        onClose={() => void sheet.close()}
        coupon={coupon}
        list={list}
        cart={cart}
      />
    </section>
  );
}
