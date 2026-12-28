import { getAuthMode } from '@/lib/auth/config';
import type { CouponAdapter } from '../types';
import { createLaravelCoupons } from './laravel';
import { mockCoupons } from './mock';

export function getCoupons(): CouponAdapter {
  return getAuthMode() === 'mock' ? mockCoupons : createLaravelCoupons();
}
