import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

export const addressKeys = {
  /** Per customer, so nobody sees the list of whoever was signed in before. */
  list: (customerId: string | undefined) => ['addresses', customerId ?? 'guest'] as const
};

/** Every change can move the default and the order, so the list is read again. */
export function useReloadAddresses() {
  const client = useQueryClient();
  return useCallback(() => client.invalidateQueries({ queryKey: ['addresses'] }), [client]);
}
