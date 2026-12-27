import { describe, expect, it } from 'vitest';
import { NO_FILTERS, type ShopFilters } from '../list-query';
import { createLaravelShop } from './laravel';
import { mockShop } from './mock';

const WHITEFIELD = { latitude: 12.9698, longitude: 77.75 };
const KORAMANGALA = { latitude: 12.9352, longitude: 77.6245 };
const DEVANAHALLI = { latitude: 13.2473, longitude: 77.7085 };
const query = (filters: Partial<ShopFilters> = {}, page = 1) =>
  ({ sort: 'recommended', page, filters: { ...NO_FILTERS, ...filters } }) as const;

function backend(answer: () => Response) {
  const calls: Request[] = [];
  const shop = createLaravelShop({
    forwardedHeaders: async () => ({ 'X-Forwarded-For': '203.0.113.7' }),
    fetch: async (request) => {
      calls.push(request);
      return answer();
    }
  });
  return { shop, calls };
}

describe('laravel shop', () => {
  it('sends the place in a header and never in the address', async () => {
    const { shop, calls } = backend(() => Response.json({ data: { rows: [] } }));
    await shop.home(KORAMANGALA);
    await shop.home(null);
    expect(calls[0]!.url).toBe('http://localhost:8001/customer/v1/catalog/home');
    expect(calls[0]!.headers.get('x-delivery-location')).toBe('12.9352,77.6245');
    expect(calls[0]!.headers.get('x-forwarded-for')).toBe('203.0.113.7');
    expect(calls[1]!.headers.has('x-delivery-location')).toBe(false);
  });

  it('writes filters as Laravel reads them, and reads page numbers and details', async () => {
    const details = { filters: { offer: 3 }, category: { name: 'Milk' } };
    const { shop, calls } = backend(() =>
      Response.json({ data: [], meta: { current_page: 2, last_page: 4, total: 90, details } })
    );
    const page = await shop.category(
      'milk',
      query({ offer: true, country: ['be', 'it'] }, 2),
      null
    );
    const url = new URL(calls[0]!.url);
    expect(url.pathname).toBe('/customer/v1/catalog/categories/milk/products');
    expect(url.searchParams.get('offer')).toBe('1');
    expect(url.searchParams.has('our_store')).toBe(false);
    expect(url.searchParams.getAll('country[]')).toEqual(['be', 'it']);
    expect(url.searchParams.get('page')).toBe('2');
    expect(page).toMatchObject({ page: 2, lastPage: 4, total: 90, filters: { offer: 3 }, details });
  });

  it('tells "no such product" from a broken backend', async () => {
    const missing = backend(() => Response.json({ code: 'NOT_FOUND' }, { status: 404 }));
    await expect(missing.shop.product('PR-000001', null)).rejects.toMatchObject({
      code: 'NOT_FOUND'
    });
    const broken = backend(() => Response.json({}, { status: 500 }));
    await expect(broken.shop.product('PR-000001', null)).rejects.toMatchObject({
      code: 'SERVER_ERROR'
    });
  });
});

describe('mock shop', () => {
  it('has every kind of place', async () => {
    const place = async (point: typeof WHITEFIELD | null) => (await mockShop.home(point)).place;
    expect(await place(null)).toMatchObject({ kind: 'main_store', store: { open_now: true } });
    expect(await place(WHITEFIELD)).toMatchObject({ kind: 'delivers', store: null });
    expect(await place(KORAMANGALA)).toMatchObject({
      kind: 'delivers',
      store: { open_now: false }
    });
    expect(await place(DEVANAHALLI)).toMatchObject({ kind: 'nearest_store' });
  });

  it('has every state of a product', async () => {
    const state = async (number: string) => (await mockShop.product(number, null)).availability;
    expect(await state('PR-000001')).toBe('in_stock');
    expect(await state('PR-000022')).toBe('sold_out');
    expect(await state('PR-000051')).toBe('not_sold_here');
    await expect(state('PR-999999')).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('counts a filter without its own choice, so more of the same kind can be ticked', async () => {
    const all = await mockShop.category('milk', query(), null);
    const two = await mockShop.category('milk', query({ country: ['be'] }), null);
    expect(two.total).toBeLessThan(all.total);
    expect(two.filters.country).toEqual(all.filters.country);
  });
});
