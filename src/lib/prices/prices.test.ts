import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockShop } from '@/lib/shop/adapters/mock';
import { createLaravelPrices } from './adapters/laravel';
import { loadPriceBook, priceBook } from './price-book';
import type { PriceAdapter, SellerPrice } from './types';
import { withPrices } from './with-prices';

const POINT = { latitude: 12.9719, longitude: 77.6412 };
const seller = (listing_id: string | null, price_paise: number): SellerPrice => ({
  listing_id,
  vendor_id: listing_id && 'v1',
  name: 'Shop',
  in_stock: true,
  price_paise,
  mrp_paise: null,
  off_percent: null,
  lowest_price: null
});

afterEach(() => vi.restoreAllMocks());

describe('laravel prices', () => {
  it('asks as Laravel reads it, with the place in a header', async () => {
    const calls: Request[] = [];
    const prices = createLaravelPrices({
      forwardedHeaders: async () => ({}),
      fetch: async (request) => {
        calls.push(request);
        return Response.json({ data: [] });
      }
    });
    expect(await prices.list(['a', 'b'], POINT)).toEqual([]);
    const url = new URL(calls[0]!.url);
    expect(url.pathname).toBe('/customer/v1/pricing/prices');
    expect(url.searchParams.getAll('pack_size_ids[]')).toEqual(['a', 'b']);
    expect(calls[0]!.headers.get('x-delivery-location')).toBe('12.9719,77.6412');
  });
});

describe('price book', () => {
  it('keeps the sellers of a size apart', () => {
    const book = priceBook([{ pack_size_id: 'a', sellers: [seller(null, 100), seller('l1', 90)] }]);
    expect(book('a', null)?.price_paise).toBe(100);
    expect(book('a', 'l1')?.price_paise).toBe(90);
    expect(book('a', 'l2')).toBeNull();
    expect(book('b', null)).toBeNull();
  });

  it('asks each size once, at most 100 in a call, and nothing for nothing', async () => {
    const list = vi.fn<PriceAdapter['list']>(async () => []);
    const ids = Array.from({ length: 130 }, (_, i) => `s${i}`);
    await loadPriceBook({ list }, [...ids, 's1'], null);
    expect(list.mock.calls.map(([sizes]) => sizes.length)).toEqual([100, 30]);
    list.mockClear();
    await loadPriceBook({ list }, [], null);
    expect(list).not.toHaveBeenCalled();
  });
});

describe('withPrices', () => {
  it('needs one more call for a page: shown sizes of cards, all sizes of the product', async () => {
    const list = vi.fn<PriceAdapter['list']>(async () => []);
    const shop = withPrices(mockShop, { list });
    const feed = await shop.home(POINT);
    expect(list).toHaveBeenCalledOnce();
    const cards = new Set(feed.rows.flatMap(({ products }) => products.map(({ id }) => id)));
    expect(list.mock.calls[0]![0]).toHaveLength(cards.size);
    expect(list.mock.calls[0]![1]).toBe(POINT);

    list.mockClear();
    const page = await shop.product('PR-000001', POINT);
    expect(list.mock.calls[0]![0].slice(0, 3)).toEqual(page.sizes.map(({ id }) => id));
  });

  it('never lets a price of the catalog through', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const down: PriceAdapter = { list: async () => Promise.reject(new Error('down')) };
    const { sizes } = await withPrices(mockShop, down).product('PR-000001', POINT);
    for (const { seller: offer, sellers, ...size } of sizes) {
      expect(size).not.toHaveProperty('mrp_paise');
      for (const one of [offer, ...sellers]) {
        expect(one.price).toBeNull();
        expect(one).not.toHaveProperty('price_paise');
        expect(one).not.toHaveProperty('off_percent');
      }
    }
  });
});
