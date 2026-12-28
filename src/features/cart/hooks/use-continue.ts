'use client';

import { toast } from '@kiranamart/ui-web';
import { isApiError } from '@/lib/api/errors';
import type { KeptPrices } from '@/lib/bill/types';
import type { CartQuoteView } from '@/lib/cart/types';
import { useKeepPrices } from '../api/use-keep-prices';
import { useCartReload } from './cart-reload';

/** The checkout comes with KAN-85 (KAN-558) and opens here, with the id of the kept bill. */
function openCheckout(_kept: KeptPrices) {
  toast('The checkout is not open yet.');
}

/** The one place behind "Continue": the backend keeps the bill on the page, then the checkout opens. */
export function useContinue(quote: CartQuoteView | null) {
  const { mutateAsync, isPending } = useKeepPrices();
  const { reload } = useCartReload();

  async function goOn() {
    if (!quote) return;
    try {
      openCheckout(await mutateAsync(quote.bill.toPayPaise));
    } catch (error) {
      if (isApiError(error, 'PRICES_CHANGED') || isApiError(error, 'CART_NOT_READY')) {
        // The new page says what it is.
        toast('Your cart just changed. Please check it once more.');
        reload();
        return;
      }
      toast.error("We couldn't open the checkout. Check your internet and try again.");
    }
  }

  return { goOn, busy: isPending };
}
