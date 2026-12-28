// Prices from qc-backend (KAN-444), rules in its docs/quotes.md.
import { backendClient, callBackend, type BackendOptions } from '@/lib/api/call-backend';
import { at } from '@/lib/shop/adapters/backend-params';
import type { PriceAdapter } from '../types';

export function createLaravelPrices(options: BackendOptions = {}): PriceAdapter {
  return {
    async list(packSizeIds, point) {
      const { data } = await callBackend(() =>
        backendClient(options).GET('/pricing/prices', {
          params: { query: { 'pack_size_ids[]': packSizeIds }, header: at(point) }
        })
      );
      return data;
    }
  };
}
