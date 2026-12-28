'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useCallback, useRef } from 'react';

const PARAM = 'coupons';

/** The sheet has its own address, ?coupons=1, so Back closes it (PRC-W3.4). */
export function useCouponSheet() {
  const path = usePathname();
  const isOpen = useSearchParams().get(PARAM) === '1';
  /** We made the step in the history, so closing takes it back. */
  const stepped = useRef(false);

  const open = useCallback(() => {
    stepped.current = true;
    window.history.pushState(null, '', `${path}?${PARAM}=1`);
  }, [path]);

  /** Resolves when the address is the one of the cart again; load the page anew only after that. */
  const close = useCallback((): Promise<void> => {
    if (!stepped.current) {
      window.history.replaceState(null, '', path);
      return Promise.resolve();
    }
    stepped.current = false;
    return new Promise((resolve) => {
      window.addEventListener('popstate', () => resolve(), { once: true });
      window.history.back();
    });
  }, [path]);

  return { isOpen, open, close };
}
