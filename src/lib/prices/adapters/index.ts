import { getAuthMode } from '@/lib/auth/config';
import type { PriceAdapter } from '../types';
import { createLaravelPrices } from './laravel';
import { mockPrices } from './mock';

export function getPrices(): PriceAdapter {
  return getAuthMode() === 'mock' ? mockPrices : createLaravelPrices();
}
