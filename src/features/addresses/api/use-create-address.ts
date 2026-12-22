import { useMutation } from '@tanstack/react-query';
import type { CustomerAddress } from '@/lib/addresses/types';
import { apiFetch } from '@/lib/api/client-fetch';
import type { SaveAddressBody } from '../schemas/address';
import { useReloadAddresses } from './address-keys';

export function useCreateAddress() {
  const reload = useReloadAddresses();
  return useMutation({
    mutationFn: (body: SaveAddressBody) =>
      apiFetch<{ address: CustomerAddress }>('addresses', { method: 'POST', body }),
    onSuccess: () => reload()
  });
}
