'use client';

import { useEffect } from 'react';
import type { CartQuoteView } from '@/lib/cart/types';
import { useAcceptPrices } from '../api/use-accept-prices';

/** Prices that need no yes: the cart remembers them, so the green notice shows only once. */
export function useSeenOnce(quote: CartQuoteView | null) {
  const { mutate } = useAcceptPrices();
  const stamp = quote?.toSave ? quote.stamp : null;
  useEffect(() => {
    // A failure only means the same notice next time.
    if (stamp !== null) mutate(stamp);
  }, [stamp, mutate]);
}
