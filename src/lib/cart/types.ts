import type { BillView, FeeTable, FreeDeliveryView } from '@/lib/bill/types';
import type { CouponInCart } from '@/lib/coupons/types';

/** The cart as far as coupons (KAN-447) and the bill (KAN-448) need it. The real one comes with KAN-85. */
export interface CartLine {
  id: string;
  packSizeId: string;
  /** Null = our own store sells it. */
  listingId: string | null;
  name: string;
  size: string;
  /** Null = our own store. */
  sellerName: string | null;
  quantity: number;
  /**
   * The price the customer saw last: at first the one they tapped "Add" at, then the one of the cart.
   * Null: not known, then a change can't be told.
   */
  seenPricePaise: number | null;
}

export interface Cart {
  lines: CartLine[];
  /** The fees the customer saw last. */
  seenFees: FeeTable | null;
}

/** What the customer has seen now, to compare with the next time. */
export interface SeenPrices {
  /** Line id -> price of one. */
  prices: Record<string, number>;
  fees: FeeTable;
}

export interface CartAdapter {
  current(): Promise<Cart>;
  /** 0 takes the line out; the same line can come back with "Undo". */
  setQuantity(lineId: string, quantity: number): Promise<void>;
  saveSeen(seen: SeenPrices): Promise<void>;
}

/** A line of the page, with the amounts of the quote. */
export interface CartLineView {
  id: string;
  name: string;
  size: string;
  sellerName: string | null;
  quantity: number;
  /** Null: there is no bill, or nobody sells it now. */
  totalPaise: number | null;
  /** Only when it is higher than the total. */
  mrpTotalPaise: number | null;
  /** "Sold out", "Only 2 left". Null when it can be ordered. */
  problem: string | null;
  priceChange: { nowPaise: number; wasPaise: number; higher: boolean } | null;
}

export interface PriceNoticeRow {
  key: string;
  title: string;
  text: string;
  /** Ready to show: "₹219", or "Free" for the delivery fee. */
  before: string;
  now: string;
  differencePaise: number;
  higher: boolean;
  /** Only items that got more expensive can be taken out from here. */
  removeLineId: string | null;
}

/** What changed since the customer saw the cart last (PRC-W4.3). */
export interface PriceNotice {
  /** Something costs more: nobody goes on without a yes. */
  needsYes: boolean;
  title: string;
  text: string;
  /** "OK, use the new price" */
  yesText: string;
  /** "The new price is used." */
  doneText: string;
  rows: PriceNoticeRow[];
  toPayBeforePaise: number;
  toPayPaise: number;
}

export interface CartQuoteView {
  bill: BillView;
  freeDelivery: FreeDeliveryView | null;
  notice: PriceNotice | null;
  /** Names these prices and fees. The answer of the customer is only good for them. */
  stamp: string;
  /** Nothing needs a yes, but the cart does not know yet what the customer sees now. */
  toSave: boolean;
  /** Why nobody can go on with this cart, null when all is well. */
  blocked: string | null;
  /** The store whose fees these are. */
  storeName: string | null;
}

export interface CartPage {
  lines: CartLineView[];
  /** Null: the bill could not be worked out. The items stay. */
  quote: CartQuoteView | null;
  coupon: CouponInCart;
}
