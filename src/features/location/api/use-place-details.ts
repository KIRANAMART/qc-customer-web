import { useMutation } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client-fetch';
import type { PlaceDetails } from '@/lib/places/types';

/** Position and address of the search result that was tapped. */
export function usePlaceDetails() {
  return useMutation({
    mutationFn: (body: { id: string; session: string }) =>
      apiFetch<PlaceDetails>('places/details', { method: 'POST', body })
  });
}
