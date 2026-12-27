import { useInfiniteQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client-fetch';
import { listQueryString, type ShopListQuery } from '@/lib/shop/list-query';
import type { ProductListPage } from '@/lib/shop/types';

/** `api` + "?offer=1&page=2"; `api` may already have a "?" (the words of a search). */
export function listUrl(api: string, query: ShopListQuery): string {
  const text = listQueryString(query);
  return api.includes('?') ? `${api}${text.replace('?', '&')}` : `${api}${text}`;
}

/**
 * The first page came with the HTML; "Show more" adds the next ones. `loadedAt` is the time the
 * server made that page: coming back to it from a product finds the added products again, a page
 * loaded anew starts anew.
 */
export function useListPages(
  api: string,
  query: ShopListQuery,
  first: ProductListPage,
  loadedAt: number
) {
  return useInfiniteQuery({
    queryKey: ['shop-list', listUrl(api, query), loadedAt],
    queryFn: ({ pageParam, signal }) =>
      apiFetch<ProductListPage>(listUrl(api, { ...query, page: pageParam }), { signal }),
    initialPageParam: first.page,
    initialData: { pages: [first], pageParams: [first.page] },
    getNextPageParam: (last) => (last.page < last.lastPage ? last.page + 1 : undefined),
    staleTime: Infinity
  });
}
