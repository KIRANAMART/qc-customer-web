'use client';

import { useRouter } from 'next/navigation';
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  useTransition,
  type ReactNode
} from 'react';
import { useDelayedFlag } from '@/hooks/use-delayed-flag';
import type { ShopImage } from '@/lib/shop/types';

/** Which page comes, so the right grey blocks show while it loads. */
export type Destination =
  | { kind: 'product'; preview?: { name: string; image: ShopImage | null } }
  | { kind: 'category'; slug: string }
  /** Results of other words (KAN-379). */
  | { kind: 'search'; words: string }
  /** The same list with another filter or order. */
  | { kind: 'list' };

interface ShopNavigationState {
  /** `replace`: the page takes the place of the open one in the history of the browser. */
  go: (href: string, destination: Destination, options?: { replace?: boolean }) => void;
  /** Set when a page takes longer than 300 ms. */
  pending: Destination | null;
  /** True after a move inside the shop: "Back" can use the history of the browser. */
  hasHistory: () => boolean;
}

const ShopNavigationContext = createContext<ShopNavigationState>({
  go: () => {},
  pending: null,
  hasHistory: () => false
});

export const useShopNavigation = () => useContext(ShopNavigationContext);

/**
 * Moves between shop pages with skeletons. Not with loading.tsx: that starts every answer with
 * status 200, and search engines need the real 404 and 308 of a product or category.
 */
export function ShopNavigation({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [moving, startTransition] = useTransition();
  const [destination, setDestination] = useState<Destination | null>(null);
  const moves = useRef(0);
  const slow = useDelayedFlag(moving);

  const go = useCallback(
    (href: string, next: Destination, { replace = false }: { replace?: boolean } = {}) => {
      moves.current += 1;
      setDestination(next);
      startTransition(() =>
        router[replace ? 'replace' : 'push'](href, { scroll: next.kind !== 'list' })
      );
    },
    [router]
  );
  const hasHistory = useCallback(() => moves.current > 0, []);

  const state = useMemo(
    () => ({ go, hasHistory, pending: slow ? destination : null }),
    [go, hasHistory, slow, destination]
  );
  return <ShopNavigationContext value={state}>{children}</ShopNavigationContext>;
}
