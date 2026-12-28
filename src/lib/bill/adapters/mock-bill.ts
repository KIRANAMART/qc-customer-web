// The rules of BillCalculator and the changes of the backend (its docs/quotes.md), for the mock only.
import type { FeeTable, PriceChange, Quote, QuoteLine } from '../types';

export function mockBill(lines: QuoteLine[], fees: FeeTable, discountPaise: number): Quote['bill'] {
  const items = lines.reduce((sum, line) => sum + line.total_paise, 0);
  const mrp = lines.reduce((sum, line) => sum + line.mrp_total_paise, 0);
  const none = items === 0;
  const free = fees.free_from_paise !== null && items >= fees.free_from_paise;
  const step = fees.delivery_steps.findLast(({ from_paise: from }) => from <= items);
  const small = fees.small_cart && items < fees.small_cart.below_paise ? fees.small_cart : null;
  const delivery = none || free ? 0 : (step?.fee_paise ?? 0);
  const smallFee = none ? 0 : (small?.fee_paise ?? 0);
  const handling = none ? 0 : fees.handling_paise;
  return {
    item_total_paise: items,
    mrp_total_paise: mrp,
    coupon_discount_paise: discountPaise,
    delivery_fee_paise: delivery,
    small_cart_fee_paise: smallFee,
    handling_fee_paise: handling,
    to_pay_paise: items - discountPaise + delivery + smallFee + handling,
    saving_paise: mrp - items + discountPaise,
    free_delivery_missing_paise:
      fees.free_from_paise === null ? null : Math.max(0, fees.free_from_paise - items),
    small_cart_missing_paise: small ? small.below_paise - items : 0
  };
}

const FEES = [
  ['delivery_fee', 'delivery_fee_paise'],
  ['small_cart_fee', 'small_cart_fee_paise'],
  ['handling_fee', 'handling_fee_paise']
] as const;

/** Higher fees, higher prices, then what got lower; the largest difference first. */
export function mockChanges(
  items: Omit<PriceChange, 'kind'>[],
  before: Quote['bill'],
  now: Quote['bill']
): Quote['changes'] {
  const all: PriceChange[] = [
    ...FEES.map(([kind, field]) => ({
      kind,
      pack_size_id: null,
      listing_id: null,
      before_paise: before[field],
      now_paise: now[field]
    })),
    ...items.map((item) => ({ ...item, kind: 'item' as const }))
  ].filter((one) => one.before_paise !== one.now_paise);
  if (all.length === 0) return null;
  const more = (one: PriceChange) => one.now_paise - one.before_paise;
  const rank = (one: PriceChange) => (more(one) < 0 ? 2 : one.kind === 'item' ? 1 : 0);
  return {
    needs_yes: now.to_pay_paise > before.to_pay_paise || all.some((one) => more(one) > 0),
    to_pay_before_paise: before.to_pay_paise,
    items: all.toSorted((a, b) => rank(a) - rank(b) || Math.abs(more(b)) - Math.abs(more(a)))
  };
}
