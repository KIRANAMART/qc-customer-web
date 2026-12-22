import { useMutation } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client-fetch';
import { useReloadAddresses } from './address-keys';

export function useDeleteAddress() {
  const reload = useReloadAddresses();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch(`addresses/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    // Also after an error: it may be gone already.
    onSettled: () => reload()
  });
}
