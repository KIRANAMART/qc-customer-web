import { getAuthMode } from '@/lib/auth/config';
import { getPrices } from '@/lib/prices/adapters';
import { withSearchPrices } from '@/lib/prices/with-prices';
import type { CatalogSearchAdapter, SearchAdapter } from '../types';
import { createLaravelSearch } from './laravel';
import { mockSearch } from './mock';

/** AUTH_MODE decides for the whole backend, as for the shop pages. */
export function getSearch(): SearchAdapter {
  return withSearchPrices(getCatalogSearch(), getPrices());
}

/** Without the prices we show (one call less), for counting and suggestions. */
export function getCatalogSearch(): CatalogSearchAdapter {
  return getAuthMode() === 'mock' ? mockSearch : createLaravelSearch();
}
