// Mock prices (KAN-448) for the mock shop, every case of the wireframe PRC-W4.1:
//   Sunrise Chakki Atta 5 kg   lowered            Mango Drink          was cheaper before, no "% off"
//   Farm Fresh Brown Eggs 6    new on sale        Masala Chips 52 g    first price, nothing to compare
//   all others                 the same price for more than 30 days
// The cookie `qc_mock_prices=fail` answers like a backend that is down.
import { cookies } from 'next/headers';
import { ApiError } from '@/lib/api/errors';
import type { GeoPoint } from '@/lib/location/types';
import { mockPlace, sizesOf } from '@/lib/shop/adapters/mock';
import { PRODUCTS } from '@/lib/shop/adapters/mock-data';
import type { CatalogOffer } from '@/lib/shop/types';
import type { LowestPrice, PackSizePrices, PriceAdapter, SellerPrice } from '../types';

export const MOCK_PRICES_COOKIE = 'qc_mock_prices';
const DAY = 24 * 3600 * 1000;

/** Kind and rupees; null = the first price here. Only for our own store. */
const LOWEST: Record<string, [Exclude<LowestPrice['kind'], 'last_30_days'>, number] | null> = {
  'Sunrise Chakki Atta, 5 kg': ['before_this_price', 229],
  'Kesar Milk, 200 ml': ['before_this_price', 39],
  'Mango Drink, 250 ml': ['before_this_price', 22],
  'Mango Drink, 1 l': ['before_this_price', 82],
  'Farm Fresh Brown Eggs, 6 pieces': ['since_first_price', 70],
  'Masala Chips, 52 g': null
};

/** The price of today counts for eight days. */
function lowestOf(name: string, offer: CatalogOffer): LowestPrice | null {
  const day = (ago: number) => new Date(Date.now() - ago * DAY).toISOString();
  const special = offer.vendor_id === null ? LOWEST[name] : undefined;
  if (special === null) return null;
  if (!special) {
    return { paise: offer.price_paise, kind: 'last_30_days', from: day(30), until: day(0) };
  }
  const [kind, rupees] = special;
  return {
    paise: rupees * 100,
    kind,
    from: day(kind === 'since_first_price' ? 17 : 38),
    until: day(8)
  };
}

function priceOf(
  name: string,
  offer: CatalogOffer,
  mrp: number | null,
  inStock: boolean
): SellerPrice {
  const cut = mrp !== null && mrp > offer.price_paise;
  const lowest = cut ? lowestOf(name, offer) : null;
  return {
    listing_id: offer.listing_id,
    vendor_id: offer.vendor_id,
    name: offer.name,
    in_stock: inStock,
    price_paise: offer.price_paise,
    mrp_paise: mrp,
    off_percent: lowest && offer.price_paise <= lowest.paise ? offer.off_percent || null : null,
    lowest_price: lowest
  };
}

export function mockPriceList(packSizeIds: string[], point: GeoPoint | null): PackSizePrices[] {
  const place = mockPlace(point);
  const wanted = new Set(packSizeIds);
  return PRODUCTS.flatMap((product) =>
    sizesOf(product, place)
      .filter(({ id }) => wanted.has(id))
      .map((size) => ({
        pack_size_id: size.id,
        sellers: (size.in_stock ? size.sellers : [size.seller]).map((offer) =>
          priceOf(`${product.name}, ${size.label}`, offer, size.mrp_paise, size.in_stock)
        )
      }))
  );
}

export const mockPrices: PriceAdapter = {
  async list(packSizeIds, point) {
    if ((await cookies()).get(MOCK_PRICES_COOKIE)?.value === 'fail') {
      throw new ApiError('SERVER_ERROR');
    }
    return mockPriceList(packSizeIds, point);
  }
};
