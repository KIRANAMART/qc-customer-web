// Mock bill (KAN-448) for local work and Playwright: the carts of lib/cart/adapters/mock-carts.ts with
// the coupons of lib/coupons/adapters/mock.ts.
import { ApiError } from '@/lib/api/errors';
import { cartNamed, FEES, GOODS, mockCartName, type GoodId } from '@/lib/cart/adapters/mock-carts';
import { mockCoupons } from '@/lib/coupons/adapters/mock';
import type { Quote, QuoteAdapter, QuoteItem, QuoteLine } from '../types';
import { mockBill, mockChanges } from './mock-bill';

const isGood = (id: string): id is GoodId => Object.hasOwn(GOODS, id);

function lineOf(item: QuoteItem, pricePaise: number | null): QuoteLine {
  const good = isGood(item.packSizeId) ? GOODS[item.packSizeId] : null;
  const price = good ? pricePaise : null;
  const mrp = good?.mrpPaise ?? null;
  return {
    pack_size_id: item.packSizeId,
    listing_id: item.listingId,
    vendor_id: item.listingId && 'v1',
    quantity: item.quantity,
    status: !good ? 'not_sold_here' : price === null ? 'sold_out' : 'ok',
    price_paise: price,
    mrp_paise: mrp,
    total_paise: (price ?? 0) * item.quantity,
    mrp_total_paise: price === null ? 0 : Math.max(price, mrp ?? 0) * item.quantity,
    available: null
  };
}

export const mockQuotes: QuoteAdapter = {
  async quote({ items, couponCode, seenFees, keepPrices }, context): Promise<Quote> {
    const { now = {}, soldOut = [], fees = FEES, fails } = cartNamed(await mockCartName());
    if (fails) throw new ApiError('SERVER_ERROR');
    const priceOf = (id: string): number | null => {
      if (!isGood(id) || soldOut.includes(id)) return null;
      return now[id] === undefined ? GOODS[id].pricePaise : now[id] * 100;
    };
    const lines = items.map((item) => lineOf(item, priceOf(item.packSizeId)));
    const seen = items.map((item, n) => {
      const price = lines[n]!.price_paise;
      return lineOf(item, price === null ? null : (item.seenPricePaise ?? price));
    });
    const discount = async (total: number) => {
      if (couponCode === null) return null;
      return mockCoupons.check(couponCode, { ...context, itemTotalPaise: total });
    };
    const totalOf = (all: QuoteLine[]) => all.reduce((sum, line) => sum + line.total_paise, 0);
    const check = await discount(totalOf(lines));
    const bill = mockBill(lines, fees, check?.saving_paise ?? 0);
    const before = mockBill(
      seen,
      seenFees ?? fees,
      (await discount(totalOf(seen)))?.saving_paise ?? 0
    );
    const priced = lines.flatMap((line, n) =>
      line.price_paise === null
        ? []
        : [
            {
              pack_size_id: line.pack_size_id,
              listing_id: line.listing_id,
              before_paise: seen[n]!.price_paise!,
              now_paise: line.price_paise
            }
          ]
    );
    const canOrder = lines.length > 0 && lines.every(({ status }) => status === 'ok');
    return {
      lines,
      bill,
      coupon: check && {
        code: check.code,
        works: check.works,
        discount_paise: check.saving_paise,
        problem: check.problem
      },
      fees,
      changes: mockChanges(priced, before, bill),
      can_order: canOrder,
      store_name: 'Indiranagar',
      kept:
        keepPrices && canOrder
          ? { id: 'mock-quote', expires_at: new Date(Date.now() + 10 * 60_000).toISOString() }
          : null
    };
  }
};
