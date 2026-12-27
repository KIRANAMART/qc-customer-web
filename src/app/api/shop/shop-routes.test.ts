import { NextRequest } from 'next/server';
import { describe, expect, it, vi } from 'vitest';
import { mockVendorId } from '@/lib/shop/adapters/mock';
import { GET as products } from './categories/[slug]/products/route';
import { GET as seller } from './sellers/[id]/route';

// The place comes from a cookie that only exists inside a real request.
vi.mock('@/lib/location/current-location', () => ({ getChosenLocation: async () => null }));

const list = (slug: string, query = '') =>
  products(new NextRequest(`http://shop.test/api/shop/x${query}`), {
    params: Promise.resolve({ slug })
  });
const about = (id: string) =>
  seller(new NextRequest('http://shop.test/api/shop/x'), { params: Promise.resolve({ id }) });

describe('/api/shop', () => {
  it('gives the next step of a list, never cached', async () => {
    const res = await list('dairy-bread-and-eggs', '?page=2');
    expect(res.headers.get('cache-control')).toBe('private, no-store');
    const body = await res.json();
    expect(body).toMatchObject({ page: 2, lastPage: 2, total: 26 });
    expect(body.products).toHaveLength(2);
    // The category details are on the page already.
    expect(body).not.toHaveProperty('details');
  });

  it('count=1 gives only numbers', async () => {
    const body = await (await list('milk', '?offer=1&count=1')).json();
    expect(body.products).toEqual([]);
    expect(body.total).toBeGreaterThan(0);
    expect(body.filters.brand.length).toBeGreaterThan(0);
  });

  it('answers 404 for what does not exist or is no address', async () => {
    expect((await list('nope')).status).toBe(404);
    expect((await list('../orders')).status).toBe(404);
    expect((await about('../orders')).status).toBe(404);
    expect((await about(mockVendorId(99))).status).toBe(404);
  });

  it('tells who a seller is', async () => {
    expect(await (await about(mockVendorId(0))).json()).toMatchObject({
      shop_name: 'Sharma Stores'
    });
  });
});
