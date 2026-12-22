import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client-fetch';
import type { GeoPoint, Place } from '@/lib/location/types';

/** Address text of a point; `data.place` is null when it has none. */
export function useReversePlace(point: GeoPoint, enabled: boolean) {
  return useQuery({
    queryKey: ['places', 'reverse', point],
    queryFn: ({ signal }) =>
      apiFetch<{ place: Place | null }>('places/reverse', { method: 'POST', body: point, signal }),
    enabled,
    staleTime: 5 * 60_000
  });
}
