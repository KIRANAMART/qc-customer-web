import { useMutation } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client-fetch';
import type { SetLocationInput } from '@/lib/location/schemas';
import type { ChosenLocation } from '@/lib/location/types';

/** Keeps a place from the map as the delivery location. */
export function useSetLocation() {
  return useMutation({
    mutationFn: (input: SetLocationInput) =>
      apiFetch<{ location: ChosenLocation }>('location', { method: 'POST', body: input })
  });
}
