// A cart of the mock with its quote, without cookies: for tests of the views and the components.
import { mockBill, mockChanges } from '@/lib/bill/adapters/mock-bill';
import type { FeeTable, Quote, QuoteLine } from '@/lib/bill/types';
import {
  CARTS,
  FEES,
  GOODS,
  type GoodId,
  type MockCart,
  type MockCartName
} from '@/lib/cart/adapters/mock-carts';
import { lineView, quoteView } from '@/lib/cart/page-view';
import type { Cart, CartPage } from '@/lib/cart/types';

export function quotedCart(
  source: MockCartName | MockCart,
  { discountPaise = 0, code = 'FRESH20' } = {}
): { cart: Cart; quote: Quote } {
  const mock: MockCart = typeof source === 'string' ? CARTS[source] : source;
  const { now = {}, soldOut = [] } = mock;
  const fees: FeeTable = mock.fees ?? FEES;
  const seenFees = mock.seenFees ?? fees;
  const entries = Object.entries(mock.items) as [GoodId, number][];
  const lines = (priceOf: (id: GoodId) => number): QuoteLine[] =>
    entries.map(([id, quantity]) => {
      const gone = soldOut.includes(id);
      const price = priceOf(id);
      return {
        pack_size_id: id,
        listing_id: GOODS[id].seller?.listingId ?? null,
        vendor_id: null,
        quantity,
        status: gone ? 'sold_out' : 'ok',
        price_paise: gone ? null : price,
        mrp_paise: GOODS[id].mrpPaise,
        total_paise: gone ? 0 : price * quantity,
        mrp_total_paise: gone ? 0 : Math.max(price, GOODS[id].mrpPaise ?? 0) * quantity,
        available: null
      };
    });
  const today = (id: GoodId) => (now[id] === undefined ? GOODS[id].pricePaise : now[id] * 100);
  const quoted = lines(today);
  const bill = mockBill(quoted, fees, discountPaise);
  const before = mockBill(
    lines((id) => GOODS[id].pricePaise),
    seenFees,
    discountPaise
  );
  const items = entries.map(([id]) => ({
    pack_size_id: id,
    listing_id: GOODS[id].seller?.listingId ?? null,
    before_paise: GOODS[id].pricePaise,
    now_paise: today(id)
  }));
  return {
    cart: {
      seenFees,
      lines: entries.map(([id, quantity]) => ({
        id,
        packSizeId: id,
        listingId: GOODS[id].seller?.listingId ?? null,
        name: GOODS[id].name,
        size: GOODS[id].size,
        sellerName: GOODS[id].seller?.name ?? null,
        quantity,
        seenPricePaise: GOODS[id].pricePaise
      }))
    },
    quote: {
      lines: quoted,
      bill,
      coupon:
        discountPaise > 0
          ? { code, works: true, discount_paise: discountPaise, problem: null }
          : null,
      fees,
      changes: mockChanges(items, before, bill),
      can_order: soldOut.length === 0,
      store_name: 'Indiranagar',
      kept: null
    }
  };
}

export function cartPage(...args: Parameters<typeof quotedCart>): CartPage {
  const { cart, quote } = quotedCart(...args);
  return {
    lines: cart.lines.map((line, n) => lineView(line, quote, n)),
    quote: quoteView(cart, quote),
    coupon: { kind: 'none' }
  };
}
