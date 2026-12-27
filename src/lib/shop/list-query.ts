// Sort, filters and page of a product list, as they stand in the address:
//   /category/milk?offer=1&food=veg&price=0-4999,5000-9999&sort=price-low&page=2
// Used by the page, the filter sheet and our /api/shop routes; search (KAN-379) uses the same ones.
import type { components } from '@kiranamart/api-customer';

export type ShopSort = components['schemas']['ShopSort'];

export const SHOP_SORTS: readonly { value: ShopSort; label: string }[] = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'price_low', label: 'Price: low to high' },
  { value: 'price_high', label: 'Price: high to low' },
  { value: 'discount', label: 'Biggest discount' },
  { value: 'newest', label: 'Newest' }
];

export interface ShopFilters {
  /** 5% off or more. */
  offer: boolean;
  ourStore: boolean;
  foodType: string[];
  /** Brand ids. */
  brand: string[];
  /** "from-to" in paise, both included; "10000-" has no end. */
  price: string[];
  /** Two letters: "in". */
  country: string[];
}

export interface ShopListQuery {
  sort: ShopSort;
  page: number;
  filters: ShopFilters;
}

export type ChoiceFilter = 'foodType' | 'brand' | 'price' | 'country';

export const NO_FILTERS: ShopFilters = {
  offer: false,
  ourStore: false,
  foodType: [],
  brand: [],
  price: [],
  country: []
};

/** Name in the address, what a value looks like and how many the backend takes. */
const CHOICES: Record<ChoiceFilter, { param: string; value: RegExp; max: number }> = {
  foodType: { param: 'food', value: /^[a-z_]{1,40}$/, max: 10 },
  brand: { param: 'brand', value: /^[0-9a-hjkmnp-tv-z]{26}$/, max: 50 },
  price: { param: 'price', value: /^\d{1,9}-(\d{1,9})?$/, max: 10 },
  country: { param: 'origin', value: /^[a-z]{2}$/, max: 70 }
};
const CHOICE_FILTERS = Object.keys(CHOICES) as ChoiceFilter[];
const MAX_PAGE = 10_000;

export type SearchParams = Record<string, string | string[] | undefined>;

/** Anybody can type anything into the address: what we don't know is left out, never an error. */
export function parseListQuery(params: SearchParams | URLSearchParams): ShopListQuery {
  const read = (name: string): string => {
    if (params instanceof URLSearchParams) return params.getAll(name).join(',');
    const value = params[name];
    return Array.isArray(value) ? value.join(',') : (value ?? '');
  };
  const filters: ShopFilters = {
    ...NO_FILTERS,
    offer: read('offer') === '1',
    ourStore: read('our_store') === '1'
  };
  for (const filter of CHOICE_FILTERS) {
    const { param, value, max } = CHOICES[filter];
    const values = read(param)
      .toLowerCase()
      .split(',')
      .filter((v) => value.test(v));
    filters[filter] = [...new Set(values)].slice(0, max);
  }
  const sort = read('sort').replaceAll('-', '_');
  const page = Number(read('page'));
  return {
    sort: SHOP_SORTS.find((s) => s.value === sort)?.value ?? 'recommended',
    page: Number.isInteger(page) && page >= 1 && page <= MAX_PAGE ? page : 1,
    filters
  };
}

/** The other way round, always in the same order and without defaults: "" or "?offer=1&page=2". */
export function listQueryString({ sort, page, filters }: ShopListQuery): string {
  const parts: string[] = [];
  if (filters.offer) parts.push('offer=1');
  if (filters.ourStore) parts.push('our_store=1');
  for (const filter of CHOICE_FILTERS) {
    // The values are checked: letters, digits, "-" and "_" need no escaping, so commas stay readable.
    if (filters[filter].length > 0) {
      parts.push(`${CHOICES[filter].param}=${filters[filter].join(',')}`);
    }
  }
  if (sort !== 'recommended') parts.push(`sort=${sort.replaceAll('_', '-')}`);
  if (page > 1) parts.push(`page=${page}`);
  return parts.length > 0 ? `?${parts.join('&')}` : '';
}

/** How many filters are on; each choice counts. */
export function countFilters(filters: ShopFilters): number {
  return (
    Number(filters.offer) +
    Number(filters.ourStore) +
    CHOICE_FILTERS.reduce((sum, filter) => sum + filters[filter].length, 0)
  );
}

export function toggleChoice(
  filters: ShopFilters,
  filter: ChoiceFilter,
  value: string
): ShopFilters {
  const has = filters[filter].includes(value);
  return {
    ...filters,
    [filter]: has ? filters[filter].filter((v) => v !== value) : [...filters[filter], value]
  };
}

/** Not the plain list: search engines should only list that one. */
export const isNarrowed = (query: ShopListQuery) =>
  query.sort !== 'recommended' || countFilters(query.filters) > 0;
