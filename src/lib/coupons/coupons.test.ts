import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { toCouponInCart } from '@/lib/cart/coupon-in-cart';
import { createLaravelCoupons } from './adapters/laravel';
import { mockCoupons } from './adapters/mock';
import { cleanCode, isCode } from './code';
import { conditions, discountText, whenText } from './coupon-text';
import { endText, startText } from './dates';
import { failedText, refusedText, takenOffText } from './problem-text';
import type { CouponContext } from './types';

const guest = (rupees: number): CouponContext => ({
  itemTotalPaise: rupees * 100,
  point: null,
  accessToken: null
});

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-28T06:30:00Z') });
});
afterEach(() => vi.useRealTimers());

const couponOf = async (code: string) => (await mockCoupons.check(code, guest(1_000))).coupon!;

describe('texts of a coupon', () => {
  it('says what it gives, from what total and until when', async () => {
    const fresh20 = await couponOf('FRESH20');
    expect(discountText(fresh20)).toBe('20% off, up to ₹100');
    expect(whenText(fresh20)).toBe('On orders from ₹199. Until 5 January.');
    expect(whenText({ ...fresh20, min_order_paise: 0 })).toBe('On every order. Until 5 January.');
    expect(discountText(await couponOf('SAVE50'))).toBe('₹50 off');
  });

  it('makes the conditions from the fields', async () => {
    const save50 = await couponOf('SAVE50');
    expect(conditions(save50)).toEqual([
      '3 times for each customer',
      'In all our cities',
      'Lowers the item total, not the fees',
      'One coupon for each order'
    ]);
    const some = { ...save50, per_customer_limit: 1, city_names: ['Bengaluru', 'Delhi'] };
    expect(conditions(some).slice(0, 2)).toEqual([
      'Once for each customer',
      'For addresses in Bengaluru and Delhi'
    ]);
    expect(conditions({ ...some, per_customer_limit: null, only_some_areas: true })[0]).toBe(
      'For some areas of Bengaluru and Delhi'
    );
  });

  it('writes Indian time, the hour and the year only when they say something', () => {
    expect(startText('2026-12-31T12:30:00Z')).toBe('31 December, 18:00');
    expect(startText('2026-12-31T18:30:00Z')).toBe('1 January');
    expect(endText('2027-01-05T18:29:59Z')).toBe('5 January');
    expect(endText('2027-01-05T12:30:00Z')).toBe('5 January, 18:00');
    expect(endText('2025-11-12T18:29:59Z')).toBe('12 November 2025');
  });

  it('cleans what was typed', () => {
    expect(cleanCode(' fresh 20 ')).toBe('FRESH20');
    expect(['FRESH20', 'NY', 'NEW-YEAR'].map(isCode)).toEqual([true, false, false]);
  });
});

describe('one text for each reason', () => {
  it.each([
    ['SAVE500', "We don't know this code. Check the letters and numbers."],
    ['NEWYEAR100', 'NEWYEAR100 starts on 31 December, 18:00.'],
    ['DIWALI25', 'DIWALI25 ended on 12 November.'],
    ['RAIN20', 'RAIN20 is not available any more.'],
    ['HSR30', "HSR30 doesn't work for this address. It is for some areas only."],
    ['DELHI40', 'DELHI40 is used up. All 500 orders with it are placed.'],
    ['THANKS30', 'You have used THANKS30 already. It works once for each customer.'],
    ['SAVE50', 'Add ₹125 more to use SAVE50. It needs ₹299 of items, you have ₹174.']
  ])('%s', async (code, text) => {
    const { works, problem } = await mockCoupons.check(code, {
      ...guest(174),
      accessToken: 'signed-in'
    });
    expect(works).toBe(false);
    expect(refusedText(code, problem!)).toBe(text);
  });

  it('says it right for a coupon of only one order', () => {
    const problem = {
      code: 'COUPON_USED_UP' as const,
      limit: 1,
      starts_at: null,
      ends_at: null,
      min_order_paise: null,
      missing_paise: null
    };
    expect(refusedText('ONE50', problem)).toBe(
      'ONE50 is used up. The only order with it is placed.'
    );
  });

  it('says how long to wait, and what to do without a connection', () => {
    expect(failedText({ code: 'COUPON_TOO_MANY_TRIES', retryAfter: 541 })).toBe(
      'Too many wrong codes. Try again in 10 minutes. You can still use a coupon from the list.'
    );
    expect(failedText({ code: 'RATE_LIMITED', retryAfter: 20 })).toBe(
      'Too many tries. Try again in 1 minute.'
    );
    expect(failedText({ code: 'SERVER_ERROR' })).toMatch(/^We couldn't check the code/);
  });

  it('has its own words for a coupon that was in the cart', async () => {
    const problem = async (code: string) =>
      (await mockCoupons.check(code, { ...guest(327), accessToken: 'x' })).problem!;
    expect(takenOffText('FRESH20', await problem('DIWALI25'))[0]).toBe('FRESH20 ended.');
    expect(takenOffText('FRESH20', await problem('THANKS30')).join(' ')).toBe(
      'FRESH20 was taken off. You used it in an earlier order.'
    );
    expect(takenOffText('FRESH20', await problem('NOPE'))[0]).toBe(
      'FRESH20 is not available any more.'
    );
  });
});

describe('coupon in the cart', () => {
  it('is used, waits for a bigger cart, or is taken off', async () => {
    const at = async (code: string, rupees: number) =>
      toCouponInCart(await mockCoupons.check(code, guest(rupees)));
    expect(await at('FRESH20', 327)).toMatchObject({ kind: 'used', savingPaise: 6_500 });
    expect(await at('FRESH20', 900)).toMatchObject({ kind: 'used', savingPaise: 10_000 });
    expect(await at('FRESH20', 174)).toMatchObject({ kind: 'waiting', missingPaise: 2_500 });
    expect(await at('RAIN20', 327)).toMatchObject({ kind: 'taken_off' });
  });

  it('lists what works first, the largest saving on top', async () => {
    const list = await mockCoupons.list(guest(327));
    expect(list.map(({ coupon, works }) => [coupon.code, works])).toEqual([
      ['FRESH20', true],
      ['SAVE50', true],
      ['BIG120', false]
    ]);
  });
});

describe('laravel coupons', () => {
  function backend(answer: () => Response) {
    const calls: Request[] = [];
    const coupons = createLaravelCoupons({
      forwardedHeaders: async () => ({ 'X-Forwarded-For': '203.0.113.7' }),
      fetch: async (request) => {
        calls.push(request);
        return answer();
      }
    });
    return { coupons, calls };
  }
  const place = { latitude: 12.9719, longitude: 77.6412 };

  it('sends cart, place and customer', async () => {
    const { coupons, calls } = backend(() => Response.json({ data: [] }));
    await coupons.list({ itemTotalPaise: 32_700, point: place, accessToken: 'tok' });
    await coupons.list(guest(327));
    expect(calls[0]!.url).toMatch(/\/customer\/v1\/pricing\/coupons\?item_total_paise=32700$/);
    expect(calls[0]!.headers.get('x-delivery-location')).toBe('12.9719,77.6412');
    expect(calls[0]!.headers.get('authorization')).toBe('Bearer tok');
    expect(calls[0]!.headers.get('x-forwarded-for')).toBe('203.0.113.7');
    expect(calls[1]!.headers.has('authorization')).toBe(false);
  });

  it('checks a code, and tells too many wrong codes from other errors', async () => {
    const ok = backend(() => Response.json({ data: { code: 'SAVE50', works: true } }));
    expect(await ok.coupons.check('SAVE50', guest(327))).toMatchObject({ works: true });
    expect(await ok.calls[0]!.json()).toEqual({ code: 'SAVE50', item_total_paise: 32_700 });
    const blocked = backend(() =>
      Response.json(
        { code: 'COUPON_TOO_MANY_TRIES' },
        { status: 429, headers: { 'Retry-After': '540' } }
      )
    );
    await expect(blocked.coupons.check('SAVE99', guest(327))).rejects.toMatchObject({
      code: 'COUPON_TOO_MANY_TRIES',
      retryAfter: 540
    });
  });
});
