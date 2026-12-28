import { getAuthMode } from '@/lib/auth/config';
import type { QuoteAdapter } from '../types';
import { createLaravelQuotes } from './laravel';
import { mockQuotes } from './mock';

export function getQuotes(): QuoteAdapter {
  return getAuthMode() === 'mock' ? mockQuotes : createLaravelQuotes();
}
