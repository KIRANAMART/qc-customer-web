import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DELETE, POST } from './coupon/route';
import { GET } from './coupons/route';

const jar = new Map<string, string>();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name) } : undefined),
    has: (name: string) => jar.has(name)
  }),
  headers: async () => new Headers()
}));

const ask = (method: string, body?: unknown, origin = 'http://shop.test') =>
  new NextRequest('http://shop.test/api/cart/coupon', {
    method,
    headers: { 'Content-Type': 'application/json', Host: 'shop.test', Origin: origin },
    ...(body === undefined ? {} : { body: JSON.stringify(body) })
  });
const use = (code: string) => POST(ask('POST', { code }), undefined);

beforeEach(() => {
  jar.clear();
  vi.stubEnv('AUTH_MODE', 'mock');
});

describe('/api/cart/coupon', () => {
  it('keeps a code that works in a cookie only the server reads', async () => {
    const res = await use(' fresh 20');
    expect(await res.json()).toEqual({ code: 'FRESH20', savingPaise: 6_500, problem: null });
    expect(res.headers.get('set-cookie')).toMatch(/^qc_cust_coupon=FRESH20;.*HttpOnly/i);
  });

  it('counts the item total of our cart, not one of the browser', async () => {
    jar.set('qc_mock_cart', 'small');
    const res = await POST(ask('POST', { code: 'SAVE50', itemTotalPaise: 9_999_900 }), undefined);
    expect(await res.json()).toMatchObject({ problem: { code: 'COUPON_MIN_ORDER' } });
    expect(res.headers.get('set-cookie')).toBeNull();
  });

  it('answers a code we could never have made by itself', async () => {
    const res = await use('<b>');
    expect(await res.json()).toMatchObject({ problem: { code: 'COUPON_NOT_FOUND' } });
  });

  it('passes on "too many wrong codes" and how long to wait', async () => {
    const res = await use('TOOMANY99');
    expect(res.status).toBe(429);
    expect(await res.json()).toMatchObject({ code: 'COUPON_TOO_MANY_TRIES', retry_after: 600 });
  });

  it('asks a customer whose token ended to renew it, instead of answering as to a guest', async () => {
    jar.set('qc_cust_s', '1');
    expect((await use('THANKS30')).status).toBe(401);
  });

  it('refuses other sites, and forgets the code', async () => {
    const evil = 'https://evil.test';
    expect((await POST(ask('POST', { code: 'FRESH20' }, evil), undefined)).status).toBe(403);
    expect((await DELETE(ask('DELETE', undefined, evil), undefined)).status).toBe(403);
    const res = await DELETE(ask('DELETE'), undefined);
    expect(res.status).toBe(204);
    expect(res.headers.get('set-cookie')).toMatch(/^qc_cust_coupon=;.*Max-Age=0/i);
  });

  it('lists the coupons, never from a cache', async () => {
    const res = await GET(ask('GET'), undefined);
    expect(res.headers.get('cache-control')).toBe('private, no-store');
    expect(((await res.json()) as { coupons: unknown[] }).coupons).toHaveLength(3);
  });
});
