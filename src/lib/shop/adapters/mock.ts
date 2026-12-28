// Mock shop (KAN-378) for local work and Playwright, with the rules of the backend (its docs/shop.md).
// Places as in lib/location/delivery/mock.ts:
//   no location: main store Indiranagar      Indiranagar, Ulsoor: open      Koramangala: closed
//   Whitefield: only local shops deliver     Devanahalli: nearest store, to look around
// /category/server-error and /product/server-error-pr-999500 answer like a backend that is down.
import { ApiError } from '@/lib/api/errors';
import { mockDelivery } from '@/lib/location/delivery/mock';
import { hasStore, type GeoPoint } from '@/lib/location/types';
import type { ShopFilters, ShopSort } from '../list-query';
import { MIN_OFFER_PERCENT, shownSize } from '../product';
import type {
  CatalogAdapter,
  CatalogHomeFeed,
  CatalogOffer,
  CatalogProduct,
  CatalogProductPage,
  CategoryNode,
  FilterMenu,
  MenuCategory,
  Seller,
  ShopPlace
} from '../types';
import { CATEGORIES, PRODUCTS, VENDORS, type MockCategory, type MockProduct } from './mock-data';
import { brokenPicture, picture } from './mock-pictures';

const PER_PAGE = 24;
const ROW = 12;
const COUNTRIES: Record<string, string> = { in: 'India', be: 'Belgium', it: 'Italy' };

/** 26 letters and digits, like the ids of the backend. */
const id = (kind: string, n: number) => `01k0dem0${kind}${String(n).padStart(17, '0')}`;
export const mockVendorId = (index: number) => id('v', index);

const BRANDS = [...new Set(PRODUCTS.flatMap((p) => p.brand ?? []))];
export const mockBrandId = (name: string) => id('b', BRANDS.indexOf(name));

// ---------- categories

export const flat = (nodes: readonly MockCategory[]): MockCategory[] =>
  nodes.flatMap((node) => [node, ...flat(node.children ?? [])]);
const ALL_CATEGORIES = flat(CATEGORIES);

export function pathTo(slug: string, nodes = CATEGORIES): MockCategory[] {
  for (const node of nodes) {
    if (node.slug === slug) return [node];
    const below = pathTo(slug, node.children ?? []);
    if (below.length > 0) return [node, ...below];
  }
  return [];
}

export const toMenu = (node: MockCategory): MenuCategory => ({
  id: id('c', ALL_CATEGORIES.indexOf(node)),
  name: node.name,
  slug: node.slug,
  image: picture(node.drawing, node.name)
});

const toNode = (node: MockCategory): CategoryNode => ({
  ...toMenu(node),
  children: (node.children ?? []).map(toNode)
});

// ---------- place

export function mockPlace(point: GeoPoint | null): ShopPlace {
  const main = { id: 'store_mock_1', name: 'Indiranagar', open_now: true };
  const bengaluru = { id: 'city_mock_1', name: 'Bengaluru' };
  const rest = { eta_minutes: 15, next_opening_at: null, closure_name: null };
  if (!point) return { kind: 'main_store', store: main, city: bengaluru, ...rest };
  const delivery = mockDelivery(point);
  if (!hasStore(delivery)) {
    const kind = delivery.city?.name === 'Bengaluru' ? 'nearest_store' : 'main_store';
    return { kind, store: main, city: bengaluru, ...rest };
  }
  return {
    kind: 'delivers',
    store: delivery.store && { ...delivery.store, open_now: delivery.serviceable },
    city: bengaluru,
    eta_minutes: delivery.store ? delivery.etaMinutes : null,
    next_opening_at: delivery.nextOpeningAt,
    closure_name: delivery.closureName
  };
}

// ---------- products

function offer(
  size: MockProduct['sizes'][number],
  place: ShopPlace,
  vendor: number | null
): CatalogOffer {
  const shop = vendor === null ? null : VENDORS[vendor]!;
  const paise = (size.price + (vendor === null ? 0 : (vendor + 1) * 6)) * 100;
  const factor = paise / (size.price * 100);
  return {
    vendor_id: vendor === null ? null : mockVendorId(vendor),
    listing_id: vendor === null ? null : id('n', vendor),
    name: shop?.name ?? place.store?.name ?? '',
    from_our_store: vendor === null,
    delivery_minutes: shop?.minutes ?? place.eta_minutes,
    open_now: shop !== null || place.store?.open_now === true,
    price_paise: paise,
    off_percent: size.mrp ? Math.max(0, Math.floor(100 - paise / size.mrp)) : 0,
    unit_price: size.unit && {
      paise: Math.round(size.unit[0] * factor * 100),
      per: size.unit[1]
    }
  };
}

export function sizesOf(product: MockProduct, place: ShopPlace): CatalogProductPage['sizes'] {
  if (product.notSold) return [];
  const vendors = product.vendor === undefined ? (product.alsoVendors ?? []) : [product.vendor];
  const sellers = [
    ...(product.vendor === undefined && place.store ? [null] : []),
    // Vendors of the mock deliver everywhere in Bengaluru.
    ...vendors
  ];
  if (sellers.length === 0) return [];
  return product.sizes.map((size, i) => {
    const offers = sellers
      .map((vendor) => offer(size, place, vendor))
      .toSorted((a, b) => Number(b.open_now) - Number(a.open_now));
    return {
      id: id('s', product.number * 10 + i),
      label: size.label,
      detail: null,
      mrp_paise: size.mrp && size.mrp * 100,
      in_stock: !size.soldOut,
      seller: offers[0]!,
      sellers: size.soldOut ? [] : offers
    };
  });
}

const numberOf = (product: MockProduct) => `PR-${String(product.number).padStart(6, '0')}`;

export function toShopProduct(product: MockProduct, place: ShopPlace): CatalogProduct {
  const sizes = sizesOf(product, place);
  const shown = sizes.find((s) => s.in_stock) ?? sizes[0];
  return {
    id: id('p', product.number),
    number: numberOf(product),
    slug: `${product.name} ${numberOf(product)}`.toLowerCase().replaceAll(' ', '-'),
    name: product.name,
    brand: product.brand ? { id: mockBrandId(product.brand), name: product.brand } : null,
    sold_as: product.brand ? 'packed' : 'loose',
    food_type: product.food,
    image: product.noPicture
      ? brokenPicture(product.name)
      : picture(product.drawing, `${product.name}, front of the pack`),
    in_stock: sizes.some((s) => s.in_stock),
    shown_size_id: shown?.id ?? null,
    sizes
  };
}

export interface Item {
  source: MockProduct;
  shown: CatalogProduct;
  price: number;
  offer: CatalogOffer;
}

/** What is sold at the place in these categories, best first ("Recommended"). */
export function rangeOf(place: ShopPlace, category: MockCategory | null): Item[] {
  const here = category ? new Set(flat([category]).map((node) => node.slug)) : null;
  return PRODUCTS.filter((p) => !here || here.has(p.category))
    .map((source) => ({ source, shown: toShopProduct(source, place) }))
    .flatMap(({ source, shown }) => {
      const size = shownSize(shown);
      return size
        ? [{ source, shown, price: size.seller.price_paise, offer: size.seller } satisfies Item]
        : [];
    })
    .toSorted(
      (a, b) =>
        Number(b.shown.in_stock) - Number(a.shown.in_stock) ||
        (a.offer.delivery_minutes ?? 999) - (b.offer.delivery_minutes ?? 999)
    );
}

// ---------- filters and orders

const inStep = (price: number, step: string) => {
  const [from, to] = step.split('-');
  return price >= Number(from) && (!to || price <= Number(to));
};

const FITS: Record<keyof ShopFilters, (item: Item, filters: ShopFilters) => boolean> = {
  category: (i, f) => f.category.length === 0 || f.category.includes(i.source.category),
  offer: (i, f) => !f.offer || i.offer.off_percent >= MIN_OFFER_PERCENT,
  ourStore: (i, f) => !f.ourStore || i.offer.from_our_store,
  foodType: (i, f) => f.foodType.length === 0 || f.foodType.includes(i.source.food ?? ''),
  brand: (i, f) => f.brand.length === 0 || f.brand.includes(i.shown.brand?.id ?? ''),
  price: (i, f) => f.price.length === 0 || f.price.some((step) => inStep(i.price, step)),
  country: (i, f) => f.country.length === 0 || f.country.includes(i.source.country ?? 'in')
};

export const applyFilters = (items: Item[], filters: ShopFilters, without?: keyof ShopFilters) =>
  items.filter((item) =>
    (Object.keys(FITS) as (keyof ShopFilters)[]).every(
      (name) => name === without || FITS[name](item, filters)
    )
  );

function choices(
  items: Item[],
  filters: ShopFilters,
  name: 'foodType' | 'brand' | 'country',
  valueOf: (item: Item) => string | null,
  labelOf: (value: string) => string,
  keepSingle = false
) {
  const all = [...new Set(items.flatMap((item) => valueOf(item) ?? []))];
  if (all.length < (keepSingle ? 1 : 2)) return [];
  const others = applyFilters(items, filters, name);
  return all
    .map((value) => ({
      value,
      label: labelOf(value),
      count: others.filter((item) => valueOf(item) === value).length
    }))
    .filter(({ value, count }) => count > 0 || filters[name].includes(value))
    .toSorted((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

const PRICE_STEPS = ['0-4999', '5000-9999', '10000-'];

export function menuOf(items: Item[], filters: ShopFilters): FilterMenu {
  const on = (name: 'offer' | 'ourStore') =>
    applyFilters(items, { ...filters, [name]: true }).length;
  const ours = items.filter((item) => item.offer.from_our_store).length;
  const others = applyFilters(items, filters, 'price');
  const steps = PRICE_STEPS.filter((step) => items.some((item) => inStep(item.price, step)));
  return {
    offer: items.some((item) => item.offer.off_percent >= MIN_OFFER_PERCENT) ? on('offer') : null,
    our_store: ours === 0 || ours === items.length ? null : on('ourStore'),
    food_type: choices(
      items,
      filters,
      'foodType',
      (i) => i.source.food,
      (value) => (value === 'veg' ? 'Veg' : 'Non-veg')
    ),
    brand: choices(
      items,
      filters,
      'brand',
      (i) => i.shown.brand?.id ?? null,
      (value) => BRANDS.find((name) => mockBrandId(name) === value) ?? value
    ),
    price: (steps.length < 2 ? [] : steps)
      .map((value) => ({ value, count: others.filter((i) => inStep(i.price, value)).length }))
      .filter(({ value, count }) => count > 0 || filters.price.includes(value)),
    country: choices(
      items,
      filters,
      'country',
      (i) => i.source.country ?? 'in',
      (value) => COUNTRIES[value] ?? value,
      true
    ).toSorted(
      (a, b) =>
        Number(b.value === 'in') - Number(a.value === 'in') || a.label.localeCompare(b.label)
    )
  };
}

const ORDERS: Record<ShopSort, ((a: Item, b: Item) => number) | null> = {
  recommended: null,
  price_low: (a, b) => a.price - b.price,
  price_high: (a, b) => b.price - a.price,
  discount: (a, b) => b.offer.off_percent - a.offer.off_percent,
  newest: (a, b) => b.source.number - a.source.number
};

export function sorted(items: Item[], sort: ShopSort): Item[] {
  const order = ORDERS[sort];
  if (!order) return items;
  return items.toSorted(
    (a, b) => Number(b.shown.in_stock) - Number(a.shown.in_stock) || order(a, b)
  );
}

// ---------- pages

const notFound = () => new ApiError('NOT_FOUND', { message: 'Not found.' });
const down = () => new ApiError('SERVER_ERROR', { message: 'The server could not be reached.' });

function home(place: ShopPlace): CatalogHomeFeed {
  const inStock = (category: MockCategory | null) =>
    rangeOf(place, category).filter((item) => item.shown.in_stock);
  const least = place.store ? 4 : 1;
  const offers = inStock(null)
    .filter((item) => item.offer.off_percent >= MIN_OFFER_PERCENT)
    .toSorted((a, b) => b.offer.off_percent - a.offer.off_percent);
  const mains = CATEGORIES.map((node) => ({ node, items: inStock(node) }));
  return {
    place,
    categories: mains.filter(({ items }) => items.length > 0).map(({ node }) => toMenu(node)),
    rows: [
      { category: null, items: offers },
      ...mains.map(({ node, items }) => {
        const { id: categoryId, name, slug } = toMenu(node);
        return { category: { id: categoryId, name, slug }, items };
      })
    ]
      .filter(({ items }) => items.length >= least)
      .slice(0, 6)
      .map(({ category, items }) => ({
        category,
        products: items.slice(0, ROW).map((item) => item.shown)
      }))
  };
}

const detail = (code: string, name: string, display: string) => ({ code, name, display });

function productPage(product: MockProduct, place: ShopPlace): CatalogProductPage {
  const { shown_size_id, sizes: _cardSizes, ...fields } = toShopProduct(product, place);
  const sizes = sizesOf(product, place);
  const path = pathTo(product.category);
  const medicine = path[0]?.slug === 'basic-medicines';
  const loose = fields.sold_as === 'loose';
  const similar = medicine
    ? []
    : rangeOf(place, path[0] ?? null)
        .filter((item) => item.source !== product && item.shown.in_stock)
        .slice(0, ROW)
        .map((item) => item.shown);
  const country = COUNTRIES[product.country ?? 'in']!;
  return {
    ...fields,
    place,
    shown_size_id,
    sizes,
    availability: sizes.length === 0 ? 'not_sold_here' : fields.in_stock ? 'in_stock' : 'sold_out',
    category_path: path.map(({ name, slug }) => ({ name, slug })),
    medicine,
    description: medicine
      ? 'Balm for the skin. For use on the outside of the body only.'
      : `${product.name} for every day.`,
    images: [
      ...(fields.image ? [{ size_id: null, image: fields.image }] : []),
      ...(loose || product.noPicture
        ? []
        : [{ size_id: null, image: picture('label', `${product.name}, back of the pack`) }])
    ],
    details: [
      ...(product.food
        ? [
            detail('food_type', 'Food type', product.food === 'veg' ? 'Veg' : 'Non-veg'),
            detail('shelf_life', 'Shelf life', loose ? '5 days' : '90 days')
          ]
        : []),
      detail('storage', 'Storage', 'Room temperature'),
      detail('country_of_origin', 'Country of origin', country)
    ],
    label: loose
      ? null
      : {
          role: 'manufacturer',
          maker: 'Example Foods Ltd, Plot 7, Mill Road, Pune 411001',
          care: '1800 000 0000, care@example.com',
          importer: product.country ? 'Example Imports Ltd, 3 Harbour Road, Mumbai 400001' : null,
          fssai: product.food ? '10012000000000' : null,
          ingredients: product.food ? `${product.name}. See the pack for allergens.` : null,
          nutrition: product.food ? '346 kcal, protein 11 g, carbohydrate 72 g, fat 1.7 g' : null
        },
    similar: similar.length >= 4 ? similar : []
  };
}

function seller(vendorId: string): Seller {
  const index = VENDORS.findIndex((_, i) => mockVendorId(i) === vendorId);
  const vendor = VENDORS[index];
  if (!vendor) throw notFound();
  return {
    id: vendorId,
    shop_name: vendor.name,
    legal_name: `${vendor.name} (example business)`,
    address: { building_street: '12, Market Road', area: 'Indiranagar', pincode: '560038' },
    contact: { phone: '+919000000000', email: 'shop@example.com' },
    fssai_number: '10012000000000',
    drug_licence_number: null
  };
}

export const mockShop: CatalogAdapter = {
  home: async (point) => home(mockPlace(point)),
  categories: async () => CATEGORIES.map(toNode),
  async category(slug, { sort, page, filters }, point, perPage = PER_PAGE) {
    if (slug === 'server-error') throw down();
    const path = pathTo(slug);
    const [main, second] = path;
    const category = path.at(-1);
    if (!main || !category) throw notFound();
    const place = mockPlace(point);
    const items = rangeOf(place, category);
    const found = sorted(applyFilters(items, filters), sort);
    // Only categories with something to buy, and the open one.
    const below = (node: MockCategory | undefined) =>
      (node?.children ?? [])
        .filter((child) => path.includes(child) || rangeOf(place, child).length > 0)
        .map(toMenu);
    const menu = menuOf(items, filters);
    const { id: categoryId, name } = toMenu(category);
    return {
      products: found.slice((page - 1) * perPage, page * perPage).map((item) => item.shown),
      page,
      lastPage: Math.max(1, Math.ceil(found.length / perPage)),
      total: found.length,
      filters: menu,
      details: {
        place,
        category: {
          id: categoryId,
          name,
          slug,
          path: path.map((node) => ({ name: node.name, slug: node.slug })),
          products: items.length
        },
        sub_categories: below(main),
        third_level: below(second),
        filters: menu
      }
    };
  },
  async product(number, point) {
    if (number === 'PR-999500') throw down();
    const product = PRODUCTS.find((p) => numberOf(p) === number);
    if (!product) throw notFound();
    return productPage(product, mockPlace(point));
  },
  seller: async (vendorId) => seller(vendorId)
};
