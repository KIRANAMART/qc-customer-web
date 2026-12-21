'use client';

import { Toaster } from '@kiranamart/ui-web';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';

/** Client providers: TanStack Query (mutations never retry: OTP and login must not repeat) + toasts. */
export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: { mutations: { retry: false }, queries: { retry: 1, staleTime: 30_000 } }
      })
  );
  return (
    <QueryClientProvider client={client}>
      {children}
      <Toaster position='top-center' />
    </QueryClientProvider>
  );
}
