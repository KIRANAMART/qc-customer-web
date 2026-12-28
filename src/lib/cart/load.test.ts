import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadCartPage } from './load';

const jar = new Map<string, string>();
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { name, value: jar.get(name) } : undefined),
    has: (name: string) => jar.has(name)
  }),
  headers: async () => new Headers()
}));

beforeEach(() => {
  jar.clear();
  vi.stubEnv('AUTH_MODE', 'mock');
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

const load = (cart: string, code?: string) => {
  jar.set('qc_mock_cart', cart);
  if (code) jar.set('qc_cust_coupon', code);
  return loadCartPage();
};

describe('loadCartPage', () => {
  it('shows the coupon as the bill counts it', async () => {
    const { quote, coupon } = await load('usual', 'FRESH20');
    expect(quote?.bill.coupon).toEqual({ code: 'FRESH20', discountPaise: 6_500 });
    expect(quote?.bill.toPayPaise).toBe(26_700);
    expect(coupon).toMatchObject({
      kind: 'used',
      savingPaise: 6_500,
      coupon: { type: 'percent' }
    });
  });

  it('a coupon counts before the fees: delivery stays free', async () => {
    const { quote } = await load('one', 'FRESH20');
    expect(quote?.bill).toMatchObject({ deliveryFeePaise: 0, toPayPaise: 18_100 });
  });

  it('lets a coupon wait, or takes it off', async () => {
    expect((await load('small', 'FRESH20')).coupon).toMatchObject({
      kind: 'waiting',
      missingPaise: 2_500,
      minOrderPaise: 19_900
    });
    expect((await load('usual', 'DIWALI25')).coupon).toMatchObject({ kind: 'taken_off' });
  });

  it('works the bill out without the coupon after too many wrong codes', async () => {
    const { quote, coupon } = await load('usual', 'TOOMANY99');
    expect(quote?.bill.toPayPaise).toBe(33_200);
    expect(coupon).toEqual({ kind: 'unknown', code: 'TOOMANY99' });
  });

  it('keeps the items and the coupon when the bill fails', async () => {
    const page = await load('bill-fails', 'FRESH20');
    expect(page.quote).toBeNull();
    expect(page.lines.map(({ name, totalPaise }) => [name, totalPaise])).toContainEqual([
      'Toned Milk',
      null
    ]);
    expect(page.coupon).toEqual({ kind: 'unknown', code: 'FRESH20' });
  });

  it('an empty cart asks for no bill, and with the backend it is empty for now', async () => {
    expect(await load('empty', 'FRESH20')).toMatchObject({ quote: null, coupon: { kind: 'none' } });
    vi.stubEnv('AUTH_MODE', 'laravel');
    expect((await load('usual')).lines).toEqual([]);
  });

  it('marks what nobody sells now', async () => {
    const { lines, quote } = await load('sold-out');
    expect(lines.find(({ id }) => id === 'bread')).toMatchObject({
      problem: 'Sold out',
      totalPaise: null
    });
    expect(quote?.blocked).toMatch(/^Some items can't be ordered now/);
  });
});
