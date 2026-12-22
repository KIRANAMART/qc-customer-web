import { getAuthMode } from '@/lib/auth/config';
import { createLaravelServiceRequests } from './laravel';
import { mockServiceRequests } from './mock';
import type { ServiceRequestAdapter } from './types';

export function getServiceRequests(): ServiceRequestAdapter {
  return getAuthMode() === 'mock' ? mockServiceRequests : createLaravelServiceRequests();
}
