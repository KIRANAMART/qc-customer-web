'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { SearchSkeleton } from '@/features/search/results/search-skeleton';
import { useLocation } from '@/features/location/components/location-provider';
import { useDelayedFlag } from '@/hooks/use-delayed-flag';
import { CategorySkeleton } from '../components/category-skeleton';
import { HomeSkeleton } from '../components/home-skeleton';
import { PageBar } from '../components/page-bar';
import { ProductSkeleton } from '../components/product-skeleton';
import { useShopNavigation } from './shop-navigation';

const SEARCH_PATH = '/search';
const inCategory = (pathname: string) => pathname.startsWith('/category/');

/** The page, or grey blocks while a slow one is on its way or the location changes. */
export function ShopOutlet({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const words = useSearchParams().get('q') ?? '';
  const { pending } = useShopNavigation();
  const { changing } = useLocation();
  const slowChange = useDelayedFlag(changing);
  // Between categories the list on the left stays, see ListArea.
  const newPage =
    pending?.kind === 'product' ||
    pending?.kind === 'search' ||
    (pending?.kind === 'category' && !inCategory(pathname));

  useEffect(() => {
    if (newPage) window.scrollTo(0, 0);
  }, [newPage]);

  if (newPage && pending.kind === 'search') return <SearchSkeleton words={pending.words} />;
  if (newPage) {
    return (
      <>
        <PageBar title='Loading…' parent='/' />
        {pending.kind === 'product' ? (
          <ProductSkeleton preview={pending.preview} />
        ) : (
          <CategorySkeleton />
        )}
      </>
    );
  }
  if (slowChange) {
    if (pathname === '/') return <HomeSkeleton />;
    if (pathname === SEARCH_PATH) return <SearchSkeleton words={words} />;
    const category = inCategory(pathname);
    if (category || pathname.startsWith('/product/')) {
      return (
        <>
          <PageBar title='Loading…' parent='/' />
          {category ? <CategorySkeleton /> : <ProductSkeleton />}
        </>
      );
    }
  }
  return children;
}
