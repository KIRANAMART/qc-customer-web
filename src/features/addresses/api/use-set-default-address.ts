import { useMutation } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client-fetch';
import { useReloadAddresses } from './address-keys';

export function useSetDefaultAddress() {
  const reload = useReloadAddresses();
  return useMutation({
    mutationFn: (id: string) =>
      apiFetch(`addresses/${encodeURIComponent(id)}/make-default`, { method: 'POST' }),
    onSettled: () => reload()
  });
}
