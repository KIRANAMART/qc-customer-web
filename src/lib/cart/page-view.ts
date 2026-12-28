// The cart as the page shows it: the items of the cart with the amounts of the quote.
import type { Quote, QuoteLine } from '@/lib/bill/types';
import { billView, freeDeliveryView } from '@/lib/bill/view';
import { priceNotice } from './price-notice';
import { seenPrices, stampOf } from './seen-prices';
import type { Cart, CartLine, CartLineView, CartQuoteView } from './types';

const PROBLEM: Record<QuoteLine['status'], ((line: QuoteLine) => string) | null> = {
  ok: null,
  not_enough_stock: ({ available }) => (available ? `Only ${available} left` : 'Not enough left'),
  closed: () => 'The seller is closed now',
  sold_out: () => 'Sold out',
  not_sold_here: () => 'Not sold at this address'
};

export function lineView(line: CartLine, quote: Quote | null, n: number): CartLineView {
  const { id, name, size, sellerName, quantity } = line;
  const quoted = quote?.lines[n];
  const total = quoted?.total_paise || null;
  const change = quote?.changes?.items.find(
    ({ kind, pack_size_id: size_, listing_id: listing }) =>
      kind === 'item' && size_ === line.packSizeId && listing === line.listingId
  );
  return {
    id,
    name,
    size,
    sellerName,
    quantity,
    totalPaise: total,
    mrpTotalPaise:
      quoted && total !== null && quoted.mrp_total_paise > total ? quoted.mrp_total_paise : null,
    problem: (quoted && PROBLEM[quoted.status]?.(quoted)) ?? null,
    priceChange: change
      ? {
          nowPaise: change.now_paise,
          wasPaise: change.before_paise,
          higher: change.now_paise > change.before_paise
        }
      : null
  };
}

function blockedText({ can_order: canOrder, lines }: Quote): string | null {
  if (canOrder) return null;
  return lines.every(({ status }) => status === 'closed')
    ? 'The store is closed now. Your cart stays as it is.'
    : "Some items can't be ordered now. Remove them to continue.";
}

export function quoteView(cart: Cart, quote: Quote): CartQuoteView {
  const seen = seenPrices(cart, quote);
  const notice = priceNotice(cart, quote);
  const unseen =
    cart.seenFees === null ||
    cart.lines.some(({ id, seenPricePaise }) => seenPricePaise === null && id in seen.prices);
  return {
    bill: billView(quote),
    freeDelivery: freeDeliveryView(quote),
    notice,
    stamp: stampOf(seen),
    toSave: !notice?.needsYes && (notice !== null || unseen),
    blocked: blockedText(quote),
    storeName: quote.store_name
  };
}
