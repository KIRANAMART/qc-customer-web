// Carts of the wireframes PRC-W3.4 and PRC-W4 for local work and Playwright. The cookie `qc_mock_cart`
// picks one; nothing = ₹327. Fees as in PRC-W4: ₹25 below ₹99, ₹15 from ₹99, free from ₹199, small cart
// ₹20 below ₹99, handling ₹5.
import { cookies } from 'next/headers';
import type { FeeTable } from '@/lib/bill/types';

export const MOCK_CART_COOKIE = 'qc_mock_cart';

export interface MockGood {
  name: string;
  size: string;
  pricePaise: number;
  mrpPaise: number | null;
  seller: { listingId: string; name: string } | null;
}

const good = (
  name: string,
  size: string,
  rupees: number,
  mrp: number | null = rupees,
  seller: MockGood['seller'] = null
): MockGood => ({
  name,
  size,
  pricePaise: Math.round(rupees * 100),
  mrpPaise: mrp === null ? null : Math.round(mrp * 100),
  seller
});

export const GOODS = {
  atta: good('Sunrise Chakki Atta', '5 kg', 219, 245),
  bread: good('Whole Wheat Bread', '400 g', 52, 55),
  milk: good('Toned Milk', '500 ml', 28),
  eggs: good('Farm Eggs', '6 pieces', 66, null),
  onion: good('Onion', '1 kg', 39, null),
  rice: good('Sona Masoori Rice', '5 kg', 365, 410),
  ghee: good('Desi Ghee', '500 ml', 340, 375, { listingId: 'sharma-ghee', name: 'Sharma Stores' }),
  paneer: good('Fresh Paneer', '200 g', 89, 95),
  butter: good('Salted Butter', '100 g', 60),
  oil: good('Sunflower Oil', '1 l', 149.5, 165)
} satisfies Record<string, MockGood>;
export type GoodId = keyof typeof GOODS;

export const FEES: FeeTable = {
  delivery_steps: [
    { from_paise: 0, fee_paise: 2_500 },
    { from_paise: 9_900, fee_paise: 1_500 }
  ],
  free_from_paise: 19_900,
  small_cart: { below_paise: 9_900, fee_paise: 2_000 },
  handling_paise: 500
};

export interface MockCart {
  items: Partial<Record<GoodId, number>>;
  /** Fees of the place now, and the ones the customer saw last when they are other ones. */
  fees?: FeeTable;
  seenFees?: FeeTable;
  /** Prices in rupees that changed since the items were put into the cart. */
  now?: Partial<Record<GoodId, number>>;
  soldOut?: GoodId[];
  /** The bill can't be worked out. */
  fails?: boolean;
}

const USUAL = { atta: 1, bread: 1, milk: 2 };
const SMALL = { bread: 1, milk: 2, eggs: 1 };

export const CARTS = {
  usual: { items: USUAL },
  empty: { items: {} },
  /** ₹174, less than FRESH20 needs. */
  small: { items: SMALL },
  /** ₹80, every fee at once. */
  tiny: { items: { bread: 1, milk: 1 } },
  one: { items: { atta: 1 } },
  'nothing-saved': { items: { milk: 4, onion: 1 } },
  'never-free': {
    items: USUAL,
    fees: {
      ...FEES,
      delivery_steps: [{ from_paise: 0, fee_paise: 1_500 }],
      free_from_paise: null
    }
  },
  'no-handling': { items: USUAL, fees: { ...FEES, handling_paise: 0 } },
  'two-sellers': { items: { ...USUAL, ghee: 1 } },
  large: { items: { oil: 9, rice: 1, atta: 2 } },
  'sold-out': { items: USUAL, soldOut: ['bread'] },
  'bill-fails': { items: USUAL, fails: true },
  // What changed since the last visit (PRC-W4.3).
  up: { items: USUAL, now: { atta: 229 } },
  'up-more': { items: USUAL, now: { atta: 232 } },
  down: { items: USUAL, now: { milk: 26 } },
  mixed: { items: USUAL, now: { atta: 229, bread: 49 } },
  many: {
    items: { atta: 1, rice: 1, ghee: 1, bread: 1, milk: 2, paneer: 1 },
    now: { atta: 229, rice: 379, ghee: 349, paneer: 92, milk: 26 }
  },
  /** An item got cheaper, so the cart is below ₹199 and delivery is not free any more. */
  'fee-lost': { items: { paneer: 1, butter: 1, bread: 1 }, now: { paneer: 85 } },
  'fee-up': {
    items: SMALL,
    seenFees: FEES,
    fees: {
      ...FEES,
      delivery_steps: [
        { from_paise: 0, fee_paise: 2_500 },
        { from_paise: 9_900, fee_paise: 2_000 }
      ]
    }
  }
} satisfies Record<string, MockCart>;
export type MockCartName = keyof typeof CARTS;

export async function mockCartName(): Promise<MockCartName> {
  const name = (await cookies()).get(MOCK_CART_COOKIE)?.value ?? '';
  return Object.hasOwn(CARTS, name) ? (name as MockCartName) : 'usual';
}

export const cartNamed = (name: MockCartName): MockCart => CARTS[name];
