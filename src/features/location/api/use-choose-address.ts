import { useMutation } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client-fetch';
import type { ChosenLocation } from '@/lib/location/types';

/** A saved address becomes the delivery location. */
export function useChooseAddress() {
  return useMutation({
    mutationFn: (addressId: string) =>
      apiFetch<{ location: ChosenLocation }>('location/use-address', {
        method: 'POST',
        body: { addressId }
      })
  });
}
