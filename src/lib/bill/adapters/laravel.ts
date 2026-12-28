// The bill from qc-backend (KAN-444), rules in its docs/quotes.md.
import { backendClient, bearer, callBackend, type BackendOptions } from '@/lib/api/call-backend';
import { at } from '@/lib/shop/adapters/backend-params';
import type { QuoteAdapter } from '../types';

export function createLaravelQuotes(options: BackendOptions = {}): QuoteAdapter {
  return {
    async quote({ items, couponCode, seenFees, keepPrices = false }, { point, accessToken }) {
      const { data } = await callBackend(() =>
        backendClient(options).POST('/pricing/quotes', {
          // A guest sends no token.
          ...(accessToken ? bearer(accessToken) : {}),
          params: { header: at(point) },
          body: {
            items: items.map((item) => ({
              pack_size_id: item.packSizeId,
              listing_id: item.listingId,
              quantity: item.quantity,
              seen_price_paise: item.seenPricePaise
            })),
            coupon_code: couponCode,
            seen_fees: seenFees,
            keep_prices: keepPrices
          }
        })
      );
      return data;
    }
  };
}
