'use client';

import { createContext, useContext, type ReactNode } from 'react';
import type { CustomerUser } from '../api/types';

const CustomerContext = createContext<CustomerUser | null>(null);

/** The signed-in customer for client components, read on the server by the layout. */
export function CustomerProvider({
  customer,
  children
}: {
  customer: CustomerUser | null;
  children: ReactNode;
}) {
  return <CustomerContext value={customer}>{children}</CustomerContext>;
}

/** Null for a guest. */
export const useCustomer = () => useContext(CustomerContext);
