// Coupons in the cart (KAN-447). The shapes are the ones of the backend (KAN-443), taken from the
// generated client. Safe to import in the browser.
import type { components } from '@kiranamart/api-customer';
import type { GeoPoint } from '@/lib/location/types';

type Schemas = components['schemas'];

export type ShopCoupon = Schemas['ShopCouponResource'];
/** A coupon of the list, with what it does for this cart. */
export type CartCoupon = Schemas['CartCouponResource'];
export type CouponProblem = Schemas['CouponProblemResource'];
export type CouponCheck = Schemas['CouponCheckResource'];

/** What the backend needs to know to answer about coupons. */
export interface CouponContext {
  /** Selling prices x quantity, before the coupon and without fees. */
  itemTotalPaise: number;
  /** Null: no location chosen, the backend answers for the main store. */
  point: GeoPoint | null;
  /** Null: a guest. The limit for each customer is checked after login. */
  accessToken: string | null;
}

export interface CouponAdapter {
  /** First what works now, the largest saving first; then what only needs a bigger cart. */
  list(context: CouponContext): Promise<CartCoupon[]>;
  check(code: string, context: CouponContext): Promise<CouponCheck>;
}

/** The coupon the cart keeps, as the server sees it now. `coupon` is null when only its details failed. */
export type CouponInCart =
  | { kind: 'none' }
  | { kind: 'used'; code: string; coupon: ShopCoupon | null; savingPaise: number }
  /** Only the cart is too small: the coupon waits and comes back by itself. */
  | {
      kind: 'waiting';
      code: string;
      coupon: ShopCoupon | null;
      missingPaise: number;
      minOrderPaise: number;
    }
  /** It can't be used any more. Said once, then the cart forgets it. */
  | { kind: 'taken_off'; code: string; problem: CouponProblem }
  /** The check failed. The coupon stays in the cart. */
  | { kind: 'unknown'; code: string };

/** Answer of POST /api/cart/coupon. With a problem the cart stays as it was. */
export interface UseCouponAnswer {
  code: string;
  savingPaise: number;
  problem: CouponProblem | null;
}
