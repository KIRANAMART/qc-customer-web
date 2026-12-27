'use client';

import type { ReactNode } from 'react';
import { ProductCardSkeletons } from '../components/product-card-skeleton';
import { GRID } from '../components/product-grid';
import { useShopNavigation } from '../navigation/shop-navigation';

/** The products of a list page: grey blocks while another category, filter or order loads. */
export function ListArea({ children }: { children: ReactNode }) {
  const { pending } = useShopNavigation();
  if (pending?.kind === 'list' || pending?.kind === 'category') {
    return (
      <div role='status' aria-label='Loading products'>
        <ProductCardSkeletons count={8} className={GRID} />
      </div>
    );
  }
  return children;
}
