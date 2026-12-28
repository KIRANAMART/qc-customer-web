import { useMutation } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client-fetch';

export function useRemoveCoupon() {
  return useMutation({ mutationFn: () => apiFetch('cart/coupon', { method: 'DELETE' }) });
}
