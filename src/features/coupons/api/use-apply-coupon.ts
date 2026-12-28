import { useMutation } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client-fetch';
import type { UseCouponAnswer } from '@/lib/coupons/types';

/** Puts a coupon into the cart, instead of the one that is there. */
export function useApplyCoupon() {
  return useMutation({
    mutationFn: (code: string) =>
      apiFetch<UseCouponAnswer>('cart/coupon', { method: 'POST', body: { code } })
  });
}
