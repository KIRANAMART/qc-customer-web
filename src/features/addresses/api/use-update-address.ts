import { useMutation } from '@tanstack/react-query';
import type { CustomerAddress } from '@/lib/addresses/types';
import { apiFetch } from '@/lib/api/client-fetch';
import type { SaveAddressBody } from '../schemas/address';
import { useReloadAddresses } from './address-keys';

export function useUpdateAddress() {
  const reload = useReloadAddresses();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: SaveAddressBody }) =>
      apiFetch<{ address: CustomerAddress }>(`addresses/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body
      }),
    onSuccess: () => reload()
  });
}
