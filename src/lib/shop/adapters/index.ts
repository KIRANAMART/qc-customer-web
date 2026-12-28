import { getAuthMode } from '@/lib/auth/config';
import { getPrices } from '@/lib/prices/adapters';
import { withPrices } from '@/lib/prices/with-prices';
import type { CatalogAdapter, ShopAdapter } from '../types';
import { createLaravelShop } from './laravel';
import { mockShop } from './mock';

/** AUTH_MODE decides for the whole backend, as for addresses and delivery. */
export function getShop(): ShopAdapter {
  return withPrices(getCatalog(), getPrices());
}

/** Without the prices we show (one call less), for counting products. */
export function getCatalog(): CatalogAdapter {
  return getAuthMode() === 'mock' ? mockShop : createLaravelShop();
}

/**
 * Asks as the server itself, for what is kept for all visitors (sitemap, category tree). With the IP
 * of the visitor who happened to ask, it would use up the calls that visitor has for a minute.
 */
export function getServerShop(): CatalogAdapter {
  return getAuthMode() === 'mock'
    ? mockShop
    : createLaravelShop({ forwardedHeaders: async () => ({}) });
}
