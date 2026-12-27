import { getAuthMode } from '@/lib/auth/config';
import type { ShopAdapter } from '../types';
import { createLaravelShop } from './laravel';
import { mockShop } from './mock';

/** AUTH_MODE decides for the whole backend, as for addresses and delivery. */
export function getShop(): ShopAdapter {
  return getAuthMode() === 'mock' ? mockShop : createLaravelShop();
}

/**
 * Asks as the server itself, for what is kept for all visitors (sitemap, category tree). With the IP
 * of the visitor who happened to ask, it would use up the calls that visitor has for a minute.
 */
export function getServerShop(): ShopAdapter {
  return getAuthMode() === 'mock'
    ? mockShop
    : createLaravelShop({ forwardedHeaders: async () => ({}) });
}
