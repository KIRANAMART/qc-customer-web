import { getAuthMode } from '@/lib/auth/config';
import type { ShopAdapter } from '../types';
import { createLaravelShop } from './laravel';
import { mockShop } from './mock';

/** AUTH_MODE decides for the whole backend, as for addresses and delivery. */
export function getShop(): ShopAdapter {
  return getAuthMode() === 'mock' ? mockShop : createLaravelShop();
}
