// The shop pages from qc-backend (KAN-372), rules in its docs/shop.md.
import type { components } from '@kiranamart/api-customer';
import { backendClient, callBackend, type BackendOptions } from '@/lib/api/call-backend';
import type { CatalogAdapter, CategoryNode } from '../types';
import { at, filterParams } from './backend-params';

function toNode({
  id,
  name,
  slug,
  image,
  children
}: components['schemas']['CustomerCategoryResource']): CategoryNode {
  return {
    id,
    name,
    slug,
    image: image?.sizes ? { alt_text: image.alt_text, sizes: image.sizes } : null,
    children: children.map(toNode)
  };
}

export function createLaravelShop(options: BackendOptions = {}): CatalogAdapter {
  const client = () => backendClient(options);
  return {
    async home(point) {
      const { data } = await callBackend(() =>
        client().GET('/catalog/home', { params: { header: at(point) } })
      );
      return data;
    },
    async categories() {
      const { data } = await callBackend(() => client().GET('/catalog/categories'));
      return data.map(toNode);
    },
    async category(categorySlug, query, point, perPage) {
      const { data, meta } = await callBackend(() =>
        client().GET('/catalog/categories/{categorySlug}/products', {
          params: {
            path: { categorySlug },
            query: {
              ...filterParams(query.filters),
              sort: query.sort,
              page: query.page,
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
    async product(product, point) {
      const { data } = await callBackend(() =>
        client().GET('/catalog/products/{product}', {
          params: { path: { product }, header: at(point) }
        })
      );
      return data;
    },
    async seller(vendor) {
      const { data } = await callBackend(() =>
        client().GET('/partners/sellers/{vendor}', { params: { path: { vendor } } })
      );
      return data;
    }
  };
}
