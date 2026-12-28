'use client';

import { useRouter } from 'next/navigation';
import {
  createContext,
  use,
  useCallback,
  useMemo,
  useState,
  useTransition,
  type ReactNode
} from 'react';

interface CartReload {
  /** The new bill is on its way: old amounts are not shown and nothing can be tapped. */
  reloading: boolean;
  /** The coupon code this reload is for, null for everything else. */
  coupon: string | null;
  reload: (coupon?: string) => void;
}

const Context = createContext<CartReload | null>(null);

/** Every change of the cart loads the page again, because only the server knows the new amounts. */
export function CartReloadProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [reloading, start] = useTransition();
  const [coupon, setCoupon] = useState<string | null>(null);
  const reload = useCallback(
    (code?: string) => {
      setCoupon(code ?? null);
      start(() => router.refresh());
    },
    [router]
  );
  const value = useMemo(
    () => ({ reloading, coupon: reloading ? coupon : null, reload }),
    [reloading, coupon, reload]
  );
  return <Context value={value}>{children}</Context>;
}

export function useCartReload(): CartReload {
  const value = use(Context);
  if (!value) throw new Error('useCartReload needs a CartReloadProvider');
  return value;
}
