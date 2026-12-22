import { useMutation } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client-fetch';

/** "Look around the shop anyway" for a place without a store. */
export function useBrowseAnyway() {
  return useMutation({ mutationFn: () => apiFetch('location/browse', { method: 'POST' }) });
}
