import { describe, expect, it } from 'vitest';
import { FEES } from '@/lib/cart/adapters/mock-carts';
import { quotedCart } from '@/test/quoted-cart';
import { createLaravelQuotes } from './adapters/laravel';
import { deliveryStepText, feesView } from './fee-text';
import type { Quote } from './types';
import { billView, freeDeliveryView } from './view';

describe('laravel quotes', () => {
  const ask = async (accessToken: string | null, point = true, keepPrices = false) => {
    const calls: Request[] = [];
    const { quote } = quotedCart('usual');
    const quotes = createLaravelQuotes({
      forwardedHeaders: async () => ({}),
      fetch: async (request) => {
        calls.push(request);
        return Response.json({ data: quote satisfies Quote });
      }
    });
    const answer = await quotes.quote(
      {
        items: [{ packSizeId: 'p1', listingId: null, quantity: 2, seenPricePaise: 2_800 }],
        couponCode: 'FRESH20',
        seenFees: FEES,
        keepPrices
      },
      { accessToken, point: point ? { latitude: 12.9719, longitude: 77.6412 } : null }
    );
    expect(answer).toEqual(quote);
    return calls[0]!;
  };

  it('sends what the customer saw, the place in a header, and who asks', async () => {
    const request = await ask('token-1');
    expect(`${request.method} ${new URL(request.url).pathname}`).toBe(
      'POST /customer/v1/pricing/quotes'
    );
    expect(request.headers.get('x-delivery-location')).toBe('12.9719,77.6412');
    expect(request.headers.get('authorization')).toBe('Bearer token-1');
    expect(await request.json()).toEqual({
      items: [{ pack_size_id: 'p1', listing_id: null, quantity: 2, seen_price_paise: 2_800 }],
      coupon_code: 'FRESH20',
      seen_fees: FEES,
      keep_prices: false
    });
  });

  it('keeps the prices only when the checkout starts', async () => {
    const request = await ask('token-1', true, true);
    expect(await request.json()).toMatchObject({ keep_prices: true });
  });

  it('works for a guest without a place', async () => {
    const request = await ask(null, false);
    expect(request.headers.has('authorization')).toBe(false);
    expect(request.headers.has('x-delivery-location')).toBe(false);
  });
});

describe('fees in words', () => {
  it('makes the ranges from the settings of the place', () => {
    expect(feesView(FEES).delivery).toEqual([
      { itemTotal: 'Below ₹99', feePaise: 2_500 },
      { itemTotal: '₹99 to ₹198.99', feePaise: 1_500 },
      { itemTotal: 'From ₹199', feePaise: 0 }
    ]);
  });

  it('has one row where nothing depends on the item total, and no "Free" where it never is', () => {
    const flat = {
      ...FEES,
      free_from_paise: null,
      delivery_steps: [{ from_paise: 0, fee_paise: 1_500 }]
    };
    expect(feesView(flat).delivery).toEqual([{ itemTotal: 'Every order', feePaise: 1_500 }]);
    expect(deliveryStepText(flat, 5_000)).toBe('For each order');
  });

  it('leaves out steps that free delivery hides', () => {
    const hidden = {
      ...FEES,
      delivery_steps: [...FEES.delivery_steps, { from_paise: 30_000, fee_paise: 500 }]
    };
    expect(feesView(hidden).delivery).toHaveLength(3);
  });

  it('says which orders pay a fee', () => {
    expect(deliveryStepText(FEES, 17_400)).toBe('For orders from ₹99 to ₹198.99');
    expect(deliveryStepText(FEES, 8_000)).toBe('For orders below ₹99');
    expect(deliveryStepText(FEES, 19_900)).toBe('For orders from ₹199');
  });
});

describe('views of the bill', () => {
  it('names only the lines that count', () => {
    const { quote } = quotedCart('nothing-saved');
    expect(billView(quote)).toMatchObject({
      mrpTotalPaise: null,
      coupon: null,
      smallCart: null,
      saving: null
    });
  });

  it('keeps the saving off MRP and the coupon apart', () => {
    const { quote } = quotedCart('usual', { discountPaise: 6_500 });
    expect(billView(quote)).toMatchObject({
      coupon: { code: 'FRESH20', discountPaise: 6_500 },
      saving: { paise: 9_400, offMrpPaise: 2_900 }
    });
  });

  it('has no bar where delivery is never free', () => {
    expect(freeDeliveryView(quotedCart('never-free').quote)).toBeNull();
    expect(freeDeliveryView(quotedCart('usual').quote)?.missingPaise).toBe(0);
    expect(freeDeliveryView(quotedCart('tiny').quote)).toMatchObject({
      missingPaise: 11_900,
      smallCartMissingPaise: 1_900
    });
  });
});
