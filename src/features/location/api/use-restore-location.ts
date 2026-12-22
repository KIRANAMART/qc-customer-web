import { useMutation } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client-fetch';
import type { ChosenLocation } from '@/lib/location/types';

/** New device: takes the last used (or default) address of the signed-in customer. */
export function useRestoreLocation() {
  return useMutation({
    mutationFn: () =>
      apiFetch<{ location: ChosenLocation | null }>('location/restore', { method: 'POST' })
  });
}
