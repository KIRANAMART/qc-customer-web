// Mock cart: one of the carts in mock-carts.ts, with what the customer did to it in a second cookie.
// Another cart in `qc_mock_cart` starts anew.
import { cookies } from 'next/headers';
import { ApiError } from '@/lib/api/errors';
import type { FeeTable } from '@/lib/bill/types';
import type { CartAdapter, CartLine } from '../types';
import { cartNamed, FEES, GOODS, mockCartName, type GoodId, type MockCartName } from './mock-carts';

const STATE_COOKIE = 'qc_mock_cart_state';

interface State {
  cart: MockCartName;
  quantities: Record<string, number>;
  prices: Record<string, number>;
  fees: FeeTable | null;
}

async function load(): Promise<State> {
  const cart = await mockCartName();
  const kept = (await cookies()).get(STATE_COOKIE)?.value;
  const state = kept ? (JSON.parse(kept) as State) : null;
  return state?.cart === cart ? state : { cart, quantities: {}, prices: {}, fees: null };
}

async function save(state: State): Promise<void> {
  (await cookies()).set(STATE_COOKIE, JSON.stringify(state), {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/'
  });
}

export const mockCart: CartAdapter = {
  async current() {
    const state = await load();
    const cart = cartNamed(state.cart);
    const lines = (Object.entries(cart.items) as [GoodId, number][]).flatMap(
      ([id, usual]): CartLine[] => {
        const quantity = state.quantities[id] ?? usual;
        if (quantity === 0) return [];
        const { name, size, pricePaise, seller } = GOODS[id];
        return [
          {
            id,
            packSizeId: id,
            listingId: seller?.listingId ?? null,
            name,
            size,
            sellerName: seller?.name ?? null,
            quantity,
            seenPricePaise: state.prices[id] ?? pricePaise
          }
        ];
      }
    );
    return { lines, seenFees: state.fees ?? cart.seenFees ?? cart.fees ?? FEES };
  },
  async setQuantity(lineId, quantity) {
    const state = await load();
    if (!Object.hasOwn(cartNamed(state.cart).items, lineId)) throw new ApiError('NOT_FOUND');
    await save({ ...state, quantities: { ...state.quantities, [lineId]: quantity } });
  },
  async saveSeen({ prices, fees }) {
    const state = await load();
    await save({ ...state, prices: { ...state.prices, ...prices }, fees });
  }
};
