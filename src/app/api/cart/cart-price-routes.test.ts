import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadCartPage } from '@/lib/cart/load';
import { PATCH } from './lines/[line]/route';
import { POST as CHECKOUT } from './checkout/route';
import { POST } from './prices/route';

const jar = new Map<string, string>();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name) } : undefined),
    has: (name: string) => jar.has(name),
    set: (name: string, value: string) => jar.set(name, value)
  }),
  headers: async () => new Headers()
}));

const ask = (method: string, body: unknown, origin = 'http://shop.test') =>
  new NextRequest('http://shop.test/api/cart/prices', {
    method,
    headers: { 'Content-Type': 'application/json', Host: 'shop.test', Origin: origin },
    body: JSON.stringify(body)
  });
const setQuantity = (line: string, quantity: number, origin?: string) =>
  PATCH(ask('PATCH', { quantity }, origin), { params: Promise.resolve({ line }) });

beforeEach(() => {
  jar.clear();
  vi.stubEnv('AUTH_MODE', 'mock');
});

describe('POST /api/cart/prices', () => {
  it('remembers the prices of the page as seen', async () => {
    jar.set('qc_mock_cart', 'up');
    const { stamp } = (await loadCartPage()).quote!;
    expect((await POST(ask('POST', { stamp }), undefined)).status).toBe(204);
    const { quote } = await loadCartPage();
    expect(quote?.notice).toBeNull();
    expect(quote?.bill.toPayPaise).toBe(34_200);
  });

  it('refuses a yes to prices that are old, and saves nothing', async () => {
    jar.set('qc_mock_cart', 'up');
    const { stamp } = (await loadCartPage()).quote!;
    jar.set('qc_mock_cart', 'up-more');
    const res = await POST(ask('POST', { stamp }), undefined);
    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({ code: 'PRICES_CHANGED' });
    expect((await loadCartPage()).quote?.notice?.needsYes).toBe(true);
  });

  it('refuses other sites', async () => {
    const res = await POST(ask('POST', { stamp: 'x' }, 'https://evil.test'), undefined);
    expect(res.status).toBe(403);
  });
});

describe('POST /api/cart/checkout', () => {
  const start = (toPayPaise: unknown, origin?: string) =>
    CHECKOUT(ask('POST', { toPayPaise }, origin), undefined);

  it('keeps the bill of the page and answers its id', async () => {
    const res = await start(33_200);
    expect(res.status).toBe(200);
    const kept = await res.json();
    expect(kept.quoteId).toBe('mock-quote');
    expect(Date.parse(kept.expiresAt)).toBeGreaterThan(Date.now());
  });

  it('counts the coupon of the cart, also one that ended after the page was loaded', async () => {
    jar.set('qc_cust_coupon', 'FRESH20');
    expect((await start(26_700)).status).toBe(200);
    jar.set('qc_cust_coupon', 'DIWALI25');
    const res = await start(26_700);
    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({ code: 'PRICES_CHANGED' });
  });

  it('refuses prices that went up without a yes, and goes on with lower ones', async () => {
    jar.set('qc_mock_cart', 'up');
    // Even when the amount is right: nobody said yes to it.
    expect(await (await start(34_200)).json()).toMatchObject({ code: 'PRICES_CHANGED' });
    jar.set('qc_mock_cart', 'down');
    expect((await start(33_200)).status).toBe(200);
  });

  it('refuses a cart that nobody can order, an empty one, wrong bodies and other sites', async () => {
    for (const cart of ['sold-out', 'empty']) {
      jar.set('qc_mock_cart', cart);
      const res = await start(33_200);
      expect(res.status).toBe(409);
      expect(await res.json()).toMatchObject({ code: 'CART_NOT_READY' });
    }
    expect((await start('332')).status).toBe(422);
    expect((await start(33_200, 'https://evil.test')).status).toBe(403);
  });
});

describe('PATCH /api/cart/lines/{line}', () => {
  it('takes an item out and brings it back', async () => {
    expect((await setQuantity('atta', 0)).status).toBe(204);
    const without = await loadCartPage();
    expect(without.lines.map(({ id }) => id)).toEqual(['bread', 'milk']);
    // Below ₹199, so delivery is not free, and that is no "changed price".
    expect(without.quote).toMatchObject({ notice: null, bill: { deliveryFeePaise: 1_500 } });
    await setQuantity('atta', 1);
    expect((await loadCartPage()).quote?.bill.toPayPaise).toBe(33_200);
  });

  it('refuses wrong numbers, unknown items and other sites', async () => {
    expect((await setQuantity('atta', -1)).status).toBe(422);
    expect((await setQuantity('atta', 1.5)).status).toBe(422);
    expect((await setQuantity('toString', 1)).status).toBe(404);
    expect((await setQuantity('atta', 0, 'https://evil.test')).status).toBe(403);
  });
});
