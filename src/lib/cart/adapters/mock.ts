// Carts of the wireframe PRC-W3.4 for local work and Playwright. The cookie `qc_mock_cart` picks one:
// nothing = ₹327, "small" = ₹174 (less than FRESH20 needs), "empty".
import { cookies } from 'next/headers';
import type { Cart, CartAdapter, CartLine } from '../types';

export const MOCK_CART_COOKIE = 'qc_mock_cart';

const line = (id: string, name: string, size: string, rupees: number, quantity: number) => ({
  id,
  name,
  size,
  quantity,
  totalPaise: rupees * quantity * 100
});

const ATTA = line('atta', 'Sunrise Chakki Atta', '5 kg', 219, 1);
const BREAD = line('bread', 'Whole Wheat Bread', '400 g', 52, 1);
const MILK = line('milk', 'Toned Milk', '500 ml', 28, 2);
const EGGS = line('eggs', 'Farm Eggs', '6 pieces', 66, 1);

const CARTS: Record<string, CartLine[]> = {
  small: [BREAD, MILK, EGGS],
  empty: []
};

const cartOf = (lines: CartLine[]): Cart => ({
  lines,
  itemTotalPaise: lines.reduce((sum, { totalPaise }) => sum + totalPaise, 0)
});

export const mockCart: CartAdapter = {
  async current() {
    const which = (await cookies()).get(MOCK_CART_COOKIE)?.value ?? '';
    return cartOf(CARTS[which] ?? [ATTA, BREAD, MILK]);
  }
};
