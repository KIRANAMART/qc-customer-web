// Product search from qc-backend (KAN-373), rules in its docs/search.md.
import { backendClient, callBackend, type BackendOptions } from '@/lib/api/call-backend';
import { at, filterParams, some } from '@/lib/shop/adapters/backend-params';
import type { CatalogSearchAdapter } from '../types';

export function createLaravelSearch(options: BackendOptions = {}): CatalogSearchAdapter {
  const client = () => backendClient(options);
  return {
    async search(q, { sort, page, filters }, point, perPage) {
      const { data, meta } = await callBackend(() =>
        client().GET('/catalog/search', {
          params: {
            query: {
              q,
              ...filterParams(filters),
              'category[]': some(filters.category),
              sort: sort === 'recommended' ? 'best_match' : sort,
              page,
              per_page: perPage
            },
            header: at(point)
          }
        })
      );
      return {
        products: data,
        page: meta.current_page,
        lastPage: meta.last_page,
        total: meta.total,
        filters: meta.details.filters,
        details: meta.details
      };
    },
    async suggestions(q, point) {
      const { data } = await callBackend(() =>
        client().GET('/catalog/search/suggestions', { params: { query: { q }, header: at(point) } })
      );
      return data;
    },
    async popularWords(point) {
      const { data } = await callBackend(() =>
        client().GET('/catalog/search/popular', { params: { header: at(point) } })
      );
      return data.words;
    }
  };
}
