import { NextRequest } from 'next/server';
import { describe, expect, it, vi } from 'vitest';
import { GET as popular } from './popular/route';
import { GET as search } from './route';
import { GET as suggestions } from './suggestions/route';

// The place comes from a cookie that only exists inside a real request.
vi.mock('@/lib/location/current-location', () => ({ getChosenLocation: async () => null }));

const req = (query: string) => new NextRequest(`http://shop.test/api/shop/search${query}`);

describe('/api/shop/search', () => {
  it('gives the next step of the results, never cached', async () => {
    const res = await search(req('?q=everything&page=2'), {});
    expect(res.headers.get('cache-control')).toBe('private, no-store');
    const body = await res.json();
    expect(body).toMatchObject({ page: 2, lastPage: 3, total: 50 });
    expect(body.products).toHaveLength(24);
    expect(body).not.toHaveProperty('details');
  });

  it('count=1 gives only numbers, with the categories', async () => {
    const body = await (await search(req('?q=milk&category=toned-milk&count=1'), {})).json();
    expect(body.products).toEqual([]);
    expect(body.total).toBe(5);
    expect(body.filters.category).toContainEqual({
      value: 'toned-milk',
      label: 'Toned milk',
      count: 5
    });
  });

  it('refuses less than two letters', async () => {
    expect((await search(req('?q=a'), {})).status).toBe(422);
    expect((await suggestions(req('/suggestions?q=%20-'), {})).status).toBe(422);
    expect((await suggestions(req('/suggestions'), {})).status).toBe(422);
  });

  it('passes on how long to wait', async () => {
    const res = await suggestions(req('/suggestions?q=too+many'), {});
    expect(res.status).toBe(429);
    expect(res.headers.get('retry-after')).toBe('20');
  });

  it('gives suggestions and popular words', async () => {
    const body = await (await suggestions(req('/suggestions?q=aloo'), {})).json();
    expect(body.words[0]).toEqual({ text: 'potato', meaning_of: 'aloo' });
    expect((await (await popular(req('/popular'), {})).json()).words).toContain('milk');
  });
});
