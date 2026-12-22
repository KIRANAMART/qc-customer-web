import { useMutation } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client-fetch';
import type { ChosenLocation } from '@/lib/location/types';

/** Checks the kept location again and stores the new answer. */
export function useRefreshLocation() {
  return useMutation({
    mutationFn: () =>
      apiFetch<{ location: ChosenLocation | null }>('location/refresh', { method: 'POST' })
  });
}
