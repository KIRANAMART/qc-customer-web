import { getAuthMode } from '@/lib/auth/config';
import type { CartAdapter } from '../types';
import { mockCart } from './mock';

/** The backend has no cart before KAN-554. Until then it is always empty with AUTH_MODE=laravel. */
const emptyCart: CartAdapter = {
  current: async () => ({ lines: [], itemTotalPaise: 0 })
};

export function getCart(): CartAdapter {
  return getAuthMode() === 'mock' ? mockCart : emptyCart;
}
