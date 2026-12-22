import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client-fetch';
import type { Delivery, GeoPoint } from '@/lib/location/types';

/** Do we deliver to this point, and how fast? */
export function useCheckDelivery(point: GeoPoint) {
  return useQuery({
    queryKey: ['delivery', point],
    queryFn: ({ signal }) =>
      apiFetch<{ delivery: Delivery }>('location/check', { method: 'POST', body: point, signal })
  });
}
