import { useQuery } from '@tanstack/react-query';
import { useLocation } from '@/features/location/components/location-provider';
import { apiFetch } from '@/lib/api/client-fetch';
import { priceBook } from '@/lib/prices/price-book';
import type { PackSizePrices } from '@/lib/prices/types';

/** Prices of all sizes of a card, when its sizes are opened. Another place has other prices. */
export function useSizePrices(sizeIds: string[]) {
  const { location } = useLocation();
  return useQuery({
    queryKey: ['size-prices', sizeIds, location?.point ?? null],
    queryFn: async ({ signal }) => {
      const query = new URLSearchParams(sizeIds.map((id) => ['size', id]));
      const { prices } = await apiFetch<{ prices: PackSizePrices[] }>(`shop/prices?${query}`, {
        signal
      });
      return prices;
    },
    select: priceBook
  });
}
