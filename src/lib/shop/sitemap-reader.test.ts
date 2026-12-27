import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/api/errors';
import { mockShop } from './adapters/mock';
import { SitemapReader } from './sitemap-reader';

afterEach(() => vi.restoreAllMocks());

describe('sitemap reader', () => {
  it('lists all products and only categories with something to buy', async () => {
    const { categories, products } = await new SitemapReader(() => mockShop).get();
    expect(categories).toEqual(
      expect.arrayContaining(['dairy-bread-and-eggs', 'milk', 'toned-milk'])
    );
    expect(categories).not.toContain('frozen-food');
    // 26 dairy products are two pages.
    expect(products).toHaveLength(50);
    expect(products).toContain('sunrise-chakki-atta-pr-000001');
    expect(products).not.toContain('red-matta-rice-pr-000051');
  });

  it('reads once an hour, whoever asks', async () => {
    const categories = vi.fn(mockShop.categories);
    const reader = new SitemapReader(() => ({ ...mockShop, categories }));
    await Promise.all([reader.get(), reader.get()]);
    await reader.get();
    expect(categories).toHaveBeenCalledTimes(1);
    await reader.get(5_000, Date.now() + 3_700_000);
    expect(categories).toHaveBeenCalledTimes(2);
  });

  it('waits when the backend says "too many calls"', async () => {
    const wait = vi.fn(async () => {});
    let first = true;
    const category: typeof mockShop.category = async (...args) => {
      if (first) {
        first = false;
        throw new ApiError('RATE_LIMITED', { retryAfter: 12 });
      }
      return mockShop.category(...args);
    };
    const { products } = await new SitemapReader(() => ({ ...mockShop, category }), wait).get();
    expect(wait).toHaveBeenCalledExactlyOnceWith(12_000);
    expect(products).toHaveLength(50);
  });

  it('keeps the old list when a later read fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    let shop = mockShop;
    const reader = new SitemapReader(() => shop);
    const before = await reader.get();
    shop = { ...mockShop, category: () => Promise.reject(new ApiError('SERVER_ERROR')) };
    expect(await reader.get(5_000, Date.now() + 3_700_000)).toEqual(before);
  });

  it('does not let a slow backend hold up the answer', async () => {
    const never = { ...mockShop, categories: () => new Promise<never>(() => {}) };
    expect(await new SitemapReader(() => never).get(10)).toEqual({ categories: [], products: [] });
  });
});
