import { useMutation } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client-fetch';

/** 0 takes the line out of the cart. */
export function useSetQuantity() {
  return useMutation({
    mutationFn: ({ lineId, quantity }: { lineId: string; quantity: number }) =>
      apiFetch(`cart/lines/${encodeURIComponent(lineId)}`, { method: 'PATCH', body: { quantity } })
  });
}
