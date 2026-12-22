import { getAuthMode } from '@/lib/auth/config';
import type { AddressBookAdapter } from '../types';
import { createLaravelAddressBook } from './laravel';
import { mockAddressBook } from './mock';

export function getAddressBook(): AddressBookAdapter {
  return getAuthMode() === 'mock' ? mockAddressBook : createLaravelAddressBook();
}
