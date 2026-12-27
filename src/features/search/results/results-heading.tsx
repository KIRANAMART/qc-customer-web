'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { useShopNavigation } from '@/features/catalog/navigation/shop-navigation';

/** Gets the focus after a search, so a screen reader reads it together with the number of products. */
export function ResultsHeading({ children, countId }: { children: ReactNode; countId?: string }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const { hasHistory } = useShopNavigation();
  useEffect(() => {
    // Not on the first page of a visit: there the browser starts at the top.
    if (hasHistory()) heading.current?.focus({ preventScroll: true });
  }, [hasHistory]);
  return (
    <h1
      ref={heading}
      tabIndex={-1}
      aria-describedby={countId}
      className='text-lg leading-tight font-bold wrap-anywhere outline-none sm:text-2xl'
    >
      {children}
    </h1>
  );
}
