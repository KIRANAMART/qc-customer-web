'use client';

import { buttonVariants, cn } from '@kiranamart/ui-web';
import { FormAlert } from '@/components/form-alert';
import { listQueryString, type ShopListQuery } from '@/lib/shop/list-query';
import type { ProductListPage } from '@/lib/shop/types';
import { useListPages } from '../api/use-list-pages';
import { ProductGrid } from '../components/product-grid';
import { ShopLink } from '../navigation/shop-link';

/** A list of cards with "Show more". That is a real link to ?page=2, so search engines get on too. */
export function ProductFeed({
  path,
  api,
  query,
  first,
  loadedAt
}: {
  /** Address of the page: "/category/milk". */
  path: string;
  /** Our route for more: "shop/categories/milk/products". */
  api: string;
  query: ShopListQuery;
  first: ProductListPage;
  loadedAt: number;
}) {
  const { data, hasNextPage, fetchNextPage, isFetchingNextPage, isFetchNextPageError } =
    useListPages(api, query, first, loadedAt);
  // A product that moved between two steps would come twice.
  const products = [
    ...new Map(data.pages.flatMap((page) => page.products).map((p) => [p.id, p])).values()
  ];
  const last = data.pages.at(-1) ?? first;
  const next = `${path}${listQueryString({ ...query, page: last.page + 1 })}`;

  return (
    <>
      {first.page > 1 && (
        <ShopLink
          href={`${path}${listQueryString({ ...query, page: 1 })}`}
          to={{ kind: 'list' }}
          className={cn(buttonVariants({ variant: 'outline' }), 'h-11 self-center px-6')}
        >
          Show from the first product
        </ShopLink>
      )}
      <ProductGrid products={products} />
      {(hasNextPage || last.page > 1) && (
        <div className='flex flex-col items-center gap-2.5 py-2'>
          <p className='text-muted-foreground text-sm' role='status'>
            {isFetchingNextPage
              ? 'Loading more products…'
              : first.page === 1
                ? `Showing ${products.length} of ${last.total}`
                : `Page ${last.page} of ${last.lastPage}`}
          </p>
          {isFetchNextPageError && (
            <FormAlert>We couldn&apos;t load more. What you see is still right.</FormAlert>
          )}
          {hasNextPage && (
            // A link and not a button: it works before the page is ready, and in a new tab.
            <a
              href={next}
              aria-busy={isFetchingNextPage}
              className={cn(
                buttonVariants({ variant: 'outline' }),
                'h-11 w-full sm:w-56',
                isFetchingNextPage && 'opacity-50'
              )}
              onClick={(event) => {
                if (event.metaKey || event.ctrlKey || event.shiftKey) return;
                event.preventDefault();
                if (!isFetchingNextPage) void fetchNextPage();
              }}
            >
              {isFetchNextPageError ? 'Try again' : 'Show more'}
            </a>
          )}
        </div>
      )}
    </>
  );
}
