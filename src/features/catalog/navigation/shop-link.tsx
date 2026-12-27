'use client';

import Link from 'next/link';
import type { ComponentProps } from 'react';
import { useShopNavigation, type Destination } from './shop-navigation';

type Props = Omit<ComponentProps<typeof Link>, 'href' | 'prefetch' | 'onNavigate'> & {
  href: string;
  to: Destination;
};

/**
 * A normal link that shows the skeleton of the next page. No prefetch: a page has dozens of cards,
 * and each prefetch would ask the backend.
 */
export function ShopLink({ href, to, children, ...props }: Props) {
  const { go } = useShopNavigation();
  return (
    <Link
      {...props}
      href={href}
      prefetch={false}
      onNavigate={(event) => {
        event.preventDefault();
        go(href, to);
      }}
    >
      {children}
    </Link>
  );
}
