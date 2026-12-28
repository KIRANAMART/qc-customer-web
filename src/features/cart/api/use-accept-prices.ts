import { useMutation } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client-fetch';

/** Yes to the prices that the stamp names. 409 PRICES_CHANGED when they are old. */
export function useAcceptPrices() {
  return useMutation({
    mutationFn: (stamp: string) => apiFetch('cart/prices', { method: 'POST', body: { stamp } })
  });
}
