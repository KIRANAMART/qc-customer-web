import { useMutation } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client-fetch';
import type { KeptPrices } from '@/lib/bill/types';

/** Keeps the bill for the checkout. 409 PRICES_CHANGED or CART_NOT_READY when the page is old. */
export function useKeepPrices() {
  return useMutation({
    mutationFn: (toPayPaise: number) =>
      apiFetch<KeptPrices>('cart/checkout', { method: 'POST', body: { toPayPaise } })
  });
}
