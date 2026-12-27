import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { apiFetch } from '@/lib/api/client-fetch';
import { listQueryString, type ShopFilters } from '@/lib/shop/list-query';
import type { ProductListPage } from '@/lib/shop/types';
import { listUrl } from './use-list-pages';

const asQuery = (filters: ShopFilters) => ({ sort: 'recommended', page: 1, filters }) as const;

/** How many products the ticks in the open filter sheet give, before they are applied. */
export function useFilterCount(api: string, filters: ShopFilters) {
  const current = listQueryString(asQuery(filters));
  // Fast ticking asks once.
  const settled = useDebouncedValue(filters, 250);
  const url = listUrl(api, asQuery(settled));
  const query = useQuery({
    queryKey: ['shop-filter-count', url],
    queryFn: ({ signal }) =>
      apiFetch<ProductListPage>(`${url}${url.includes('?') ? '&' : '?'}count=1`, { signal }),
    placeholderData: keepPreviousData
  });
  const upToDate = listQueryString(asQuery(settled)) === current && !query.isPlaceholderData;
  return { ...query, counting: !upToDate || query.isFetching };
}
