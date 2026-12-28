'use client';

import { useEffect } from 'react';
import type { CouponInCart } from '@/lib/coupons/types';
import { useRemoveCoupon } from '../api/use-remove-coupon';

/** A coupon that can't be used any more: the cart forgets it, so the bar shows only once. */
export function useTakenOffOnce(coupon: CouponInCart) {
  const { mutate } = useRemoveCoupon();
  const code = coupon.kind === 'taken_off' ? coupon.code : null;
  useEffect(() => {
    if (code !== null) mutate();
  }, [code, mutate]);
}
