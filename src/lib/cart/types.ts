/** The cart as far as coupons need it (KAN-447). The real one comes with KAN-85. */
export interface CartLine {
  id: string;
  name: string;
  size: string;
  quantity: number;
  /** Price x quantity. */
  totalPaise: number;
}

export interface Cart {
  lines: CartLine[];
  /** Selling prices x quantity, before the coupon and without fees. */
  itemTotalPaise: number;
}

export interface CartAdapter {
  current(): Promise<Cart>;
}
