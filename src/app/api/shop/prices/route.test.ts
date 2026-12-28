import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GET } from './route';

const jar = new Map<string, string>();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name) } : undefined),
    has: (name: string) => jar.has(name)
  }),
  headers: async () => new Headers()
}));
const UNKNOWN = '00000000000000000000000000';
const get = (query: string) =>
  GET(new NextRequest(`http://shop.test/api/shop/prices${query}`), undefined);

beforeEach(() => {
  jar.clear();
  vi.stubEnv('AUTH_MODE', 'mock');
});

describe('GET /api/shop/prices', () => {
  it('leaves out what it does not know, and is never kept by a cache', async () => {
    const res = await get(`?size=${UNKNOWN}`);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ prices: [] });
    expect(res.headers.get('cache-control')).toBe('private, no-store');
  });

  it('refuses anything but sizes', async () => {
    expect((await get('')).status).toBe(422);
    expect((await get('?size=nothing')).status).toBe(422);
  });

  it('says when the prices could not be loaded', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    jar.set('qc_mock_prices', 'fail');
    expect((await get(`?size=${UNKNOWN}`)).status).toBe(502);
  });
});
