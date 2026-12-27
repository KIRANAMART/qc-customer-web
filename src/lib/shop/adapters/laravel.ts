// The shop pages from qc-backend (KAN-372), rules in its docs/shop.md.
import type { components } from '@kiranamart/api-customer';
import { backendClient, callBackend, type BackendOptions } from '@/lib/api/call-backend';
import type { GeoPoint } from '@/lib/location/types';
import type { ShopListQuery } from '../list-query';
import type { CategoryNode, ShopAdapter } from '../types';

/** The exact place goes in a header, never in an address or a log. */
const at = (point: GeoPoint | null) =>
  point ? { 'X-Delivery-Location': `${point.latitude},${point.longitude}` } : {};

/** Laravel takes 1 as yes, but not the word "true" that the typed client would write. */
const yes = (on: boolean) => (on ? (1 as unknown as boolean) : undefined);
const some = (values: string[]) => (values.length > 0 ? values : undefined);

const listParams = ({ sort, page, filters }: ShopListQuery) => ({
  sort,
  page,
  offer: yes(filters.offer),
  our_store: yes(filters.ourStore),
  'food_type[]': some(filters.foodType),
  'brand[]': some(filters.brand),
  'price[]': some(filters.price),
  'country[]': some(filters.country)
});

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

export function createLaravelShop(options: BackendOptions = {}): ShopAdapter {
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
            query: { ...listParams(query), per_page: perPage },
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
