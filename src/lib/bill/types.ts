// The bill of a cart (KAN-448). `Quote` is the answer of the backend (KAN-444), taken from the generated
// client. The browser gets the views below: every amount in them is ready, it adds nothing up. Safe to
// import in the browser.
import type { components } from '@kiranamart/api-customer';
import type { GeoPoint } from '@/lib/location/types';

type Schemas = components['schemas'];

export type Quote = Schemas['QuoteResource'];
export type QuoteLine = Schemas['QuoteLineResource'];
export type FeeTable = Schemas['FeeTableResource'];
export type PriceChanges = Schemas['QuoteChangesResource'];
export type PriceChange = PriceChanges['items'][number];

export interface QuoteItem {
  packSizeId: string;
  /** Null = our own store sells it. */
  listingId: string | null;
  quantity: number;
  /** The price the customer saw last. Null: nothing to compare with. */
  seenPricePaise: number | null;
}

export interface QuoteRequest {
  items: QuoteItem[];
  couponCode: string | null;
  seenFees: FeeTable | null;
  /** At the start of the checkout: the prices of this bill count for 10 minutes (`Quote.kept`). */
  keepPrices?: boolean;
}

/** What the checkout and the order get instead of amounts: the backend knows the bill behind the id. */
export interface KeptPrices {
  quoteId: string;
  /** ISO time. After it the checkout asks for new prices. */
  expiresAt: string;
}

export interface QuoteContext {
  /** Null: no location chosen, the backend answers for the main store. */
  point: GeoPoint | null;
  /** Null: a guest. */
  accessToken: string | null;
}

export interface QuoteAdapter {
  quote(request: QuoteRequest, context: QuoteContext): Promise<Quote>;
}

export interface FeeRow {
  /** "₹99 to ₹198.99" */
  itemTotal: string;
  feePaise: number;
}

/** The fees of the place, for "About the fees". */
export interface FeesView {
  delivery: FeeRow[];
  smallCart: { belowPaise: number; feePaise: number } | null;
  handlingPaise: number;
}

/** One bill for the cart, the checkout and the order page. Lines that do not count are null. */
export interface BillView {
  itemTotalPaise: number;
  /** Only when it is higher than the item total. */
  mrpTotalPaise: number | null;
  coupon: { code: string; discountPaise: number } | null;
  deliveryFeePaise: number;
  smallCart: { feePaise: number; belowPaise: number | null } | null;
  handlingPaise: number | null;
  toPayPaise: number;
  saving: { paise: number; offMrpPaise: number | null } | null;
  fees: FeesView;
}

/** The bar for free delivery. Null in the places that never have it. */
export interface FreeDeliveryView {
  /** 0 = delivery is free. */
  missingPaise: number;
  itemTotalPaise: number;
  fromPaise: number;
  /** Set while the small cart fee is on the bill. */
  smallCartMissingPaise: number | null;
}
