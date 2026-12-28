'use client';

import { toast } from '@kiranamart/ui-web';
import { useState } from 'react';
import { isApiError } from '@/lib/api/errors';
import type { CartQuoteView } from '@/lib/cart/types';
import { useAcceptPrices } from '../api/use-accept-prices';
import { useCartReload } from './cart-reload';

/** "OK, use the new price", alone or together with "Continue". */
export function usePriceAnswer(quote: CartQuoteView | null) {
  const accept = useAcceptPrices();
  const { reload } = useCartReload();
  /** The prices changed again after the customer had said yes to these ones. */
  const [refused, setRefused] = useState<string | null>(null);

  /** True when the prices of the page are the ones the customer will pay. */
  async function answer(say: 'toast' | 'nothing'): Promise<boolean> {
    if (!quote?.notice?.needsYes) return true;
    try {
      await accept.mutateAsync(quote.stamp);
    } catch (error) {
      if (isApiError(error, 'PRICES_CHANGED')) {
        accept.reset();
        setRefused(quote.stamp);
        reload();
      }
      return false;
    }
    setRefused(null);
    if (say === 'toast') toast.success(quote.notice.doneText);
    reload();
    return true;
  }

  return {
    answer,
    busy: accept.isPending,
    /** The answer could not be saved, nothing is accepted. */
    failed: accept.isError,
    again: refused !== null && refused !== quote?.stamp
  };
}
