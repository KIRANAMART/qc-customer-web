import { ApiError } from '@/lib/api/errors';
import { getAuthMode } from '@/lib/auth/config';
import type { CartAdapter } from '../types';
import { mockCart } from './mock';

const noCart = async () => {
  throw new ApiError('NOT_FOUND', { message: 'There is no cart yet.' });
};

/** The backend has no cart before KAN-554. Until then it is always empty with AUTH_MODE=laravel. */
const emptyCart: CartAdapter = {
  current: async () => ({ lines: [], seenFees: null }),
  setQuantity: noCart,
  saveSeen: noCart
};

export function getCart(): CartAdapter {
  return getAuthMode() === 'mock' ? mockCart : emptyCart;
}
