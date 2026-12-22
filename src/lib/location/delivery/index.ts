import { getAuthMode } from '@/lib/auth/config';
import { createLaravelDeliveryChecker } from './laravel';
import { mockDeliveryChecker } from './mock';
import type { DeliveryChecker } from './types';

/** AUTH_MODE decides for the whole backend: a mock login cannot read real addresses. */
export function getDeliveryChecker(): DeliveryChecker {
  return getAuthMode() === 'mock' ? mockDeliveryChecker : createLaravelDeliveryChecker();
}
