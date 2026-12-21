import { getAuthMode } from '../config';
import type { CustomerAuthAdapter } from '../types';
import { createLaravelAuthAdapter } from './laravel';
import { mockAuthAdapter } from './mock';

let laravel: CustomerAuthAdapter | undefined;

export function getAuthAdapter(): CustomerAuthAdapter {
  switch (getAuthMode()) {
    case 'mock':
      return mockAuthAdapter;
    case 'laravel':
      laravel ??= createLaravelAuthAdapter();
      return laravel;
  }
}
