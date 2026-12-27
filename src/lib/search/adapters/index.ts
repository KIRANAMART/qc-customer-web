import { getAuthMode } from '@/lib/auth/config';
import type { SearchAdapter } from '../types';
import { createLaravelSearch } from './laravel';
import { mockSearch } from './mock';

/** AUTH_MODE decides for the whole backend, as for the shop pages. */
export function getSearch(): SearchAdapter {
  return getAuthMode() === 'mock' ? mockSearch : createLaravelSearch();
}
