import { useQuery } from '@tanstack/react-query';
import { useCustomer } from '@/features/auth/components/customer-provider';
import type { AddressList } from '@/lib/addresses/types';
import { apiFetch } from '@/lib/api/client-fetch';
import { isApiError } from '@/lib/api/errors';
import { addressKeys } from './address-keys';

/** Saved addresses of the signed-in customer, each with a fresh delivery check. */
export function useAddressList() {
  const customer = useCustomer();
  return useQuery({
    queryKey: addressKeys.list(customer?.id),
    queryFn: ({ signal }) => apiFetch<AddressList>('addresses', { signal }),
    enabled: customer !== null,
    // Stores open and close: never show an old delivery line.
    staleTime: 0,
    retry: (count, error) => count < 1 && !isApiError(error, 'UNAUTHENTICATED')
  });
}
