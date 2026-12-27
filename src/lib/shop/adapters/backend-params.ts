// What category pages and search (KAN-379) send to the backend in the same way.
import type { GeoPoint } from '@/lib/location/types';
import type { ShopFilters } from '../list-query';

/** The exact place goes in a header, never in an address or a log. */
export const at = (point: GeoPoint | null) =>
  point ? { 'X-Delivery-Location': `${point.latitude},${point.longitude}` } : {};

/** Laravel takes 1 as yes, but not the word "true" that the typed client would write. */
const yes = (on: boolean) => (on ? (1 as unknown as boolean) : undefined);
export const some = (values: string[]) => (values.length > 0 ? values : undefined);

/** Everything but the category, which only search knows. */
export const filterParams = (filters: ShopFilters) => ({
  offer: yes(filters.offer),
  our_store: yes(filters.ourStore),
  'food_type[]': some(filters.foodType),
  'brand[]': some(filters.brand),
  'price[]': some(filters.price),
  'country[]': some(filters.country)
});
