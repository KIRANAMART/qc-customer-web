import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client-fetch';
import type { Seller } from '@/lib/shop/types';

/** "About this seller", asked when the sheet opens. */
export function useSeller(vendorId: string) {
  return useQuery({
    queryKey: ['shop-seller', vendorId],
    queryFn: ({ signal }) => apiFetch<Seller>(`shop/sellers/${vendorId}`, { signal })
  });
}
