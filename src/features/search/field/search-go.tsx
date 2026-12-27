'use client';

import Link from 'next/link';
import { createContext, useContext, type ComponentProps } from 'react';
import { useShopNavigation, type Destination } from '@/features/catalog/navigation/shop-navigation';

type Go = (href: string, to: Destination) => void;

const SearchGoContext = createContext<Go | null>(null);

/** Inside the panel under the field a link also closes the panel. */
export const SearchGoProvider = SearchGoContext.Provider;

/** Where links of the search lead to, in the panel and on the results page. */
export function SearchLink({
  href,
  to,
  onNavigate,
  children,
  ...props
}: Omit<ComponentProps<typeof Link>, 'href' | 'prefetch' | 'onNavigate'> & {
  href: string;
  to: Destination;
  /** Before it leaves. */
  onNavigate?: () => void;
}) {
  const { go } = useShopNavigation();
  const leave = useContext(SearchGoContext) ?? go;
  return (
    <Link
      {...props}
      href={href}
      prefetch={false}
      onNavigate={(event) => {
        event.preventDefault();
        onNavigate?.();
        leave(href, to);
      }}
    >
      {children}
    </Link>
  );
}
