import { mockPriceList } from '@/lib/prices/adapters/mock';
import type { PriceAdapter } from '@/lib/prices/types';
import { withPrices, withSearchPrices } from '@/lib/prices/with-prices';
import { mockSearch } from '@/lib/search/adapters/mock';
import { mockShop } from '@/lib/shop/adapters/mock';

/** Without the cookie that breaks the mock, which only a request has. */
export const testPrices: PriceAdapter = {
  list: async (sizeIds, point) => mockPriceList(sizeIds, point)
};
export const noPrices: PriceAdapter = {
  list: async () => {
    throw new Error('down');
  }
};

/** The mock shop and search as pages get them, with the prices we show. */
export const pricedShop = withPrices(mockShop, testPrices);
export const pricedSearch = withSearchPrices(mockSearch, testPrices);
export const shopWithoutPrices = withPrices(mockShop, noPrices);
