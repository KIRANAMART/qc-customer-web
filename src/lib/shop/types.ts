// What the shop pages show (KAN-378). The shapes are the ones of the backend (KAN-372), taken from the
// generated client, so a change there is a type error here. Safe to import in the browser.
import type { components } from '@kiranamart/api-customer';
import type { GeoPoint } from '@/lib/location/types';
import type { OfferPrice } from '@/lib/prices/types';
import type { ShopFilters, ShopListQuery } from './list-query';

type Schemas = components['schemas'];

export type ShopPlace = Schemas['ShopPlaceResource'];
export type ShopImage = Schemas['ShopImageResource'];
export type MenuCategory = Schemas['MenuCategoryResource'];

// The catalog of the backend has plain prices. What we show comes from its price list (KAN-444), which
// also knows the lowest price of 30 days, so the plain ones stay behind in lib/prices/with-prices.ts.
export type CatalogOffer = Schemas['OfferResource'];
export type CatalogProduct = Schemas['ShopProductResource'];
export type CatalogProductPage = Schemas['ProductPageResource'];
export type CatalogHomeFeed = Schemas['HomeFeedResource'];

type Priced<S extends { seller: CatalogOffer; mrp_paise: number | null }> = Omit<
  S,
  'seller' | 'mrp_paise' | 'sellers'
> & { seller: Offer };

export type Offer = Omit<CatalogOffer, 'price_paise' | 'off_percent' | 'unit_price'> & {
  /** Null: it could not be loaded. Then nothing can be bought, and we never show an older one. */
  price: OfferPrice | null;
  /** Belongs to the price `of_paise`; next to another one it would be wrong. */
  unit_price: (NonNullable<CatalogOffer['unit_price']> & { of_paise: number }) | null;
};
/** On a card only the shown size has its price; the others are loaded when the sizes open. */
export type ShopSize = Priced<Schemas['ShopSizeResource']>;
export type SizeWithSellers = Priced<Schemas['ShopSizeWithSellersResource']> & { sellers: Offer[] };
/** A product card. Search results (KAN-379) have the same shape. */
export type ShopProduct = Omit<CatalogProduct, 'sizes'> & { sizes: ShopSize[] };
export type HomeFeed = Omit<CatalogHomeFeed, 'rows'> & {
  rows: (Omit<CatalogHomeFeed['rows'][number], 'products'> & { products: ShopProduct[] })[];
};
export type FilterMenu = Schemas['FilterMenuResource'] & {
  /** Only for search results (KAN-379). */
  category?: Schemas['SearchPageResource']['filters']['category'];
};
export type CategoryDetails = Schemas['CategoryPageResource'];
export type ProductPage = Omit<CatalogProductPage, 'sizes' | 'similar'> & {
  sizes: SizeWithSellers[];
  similar: ShopProduct[];
};
export type Seller = Schemas['SellerResource'];

/** One step of a product list, for the first page and for "Show more". */
export interface ProductListPage<P = ShopProduct> {
  products: P[];
  page: number;
  lastPage: number;
  /** With the filters. */
  total: number;
  filters: FilterMenu;
}

export interface CategoryPage<P = ShopProduct> extends ProductListPage<P> {
  details: CategoryDetails;
}

/** A category of the whole tree, the same for every city. */
export interface CategoryNode extends MenuCategory {
  children: CategoryNode[];
}

/** `point` null: no location chosen, the backend answers for the main store. */
interface Shop<Home, Product, Page> {
  home(point: GeoPoint | null): Promise<Home>;
  categories(): Promise<CategoryNode[]>;
  category(
    slug: string,
    query: ShopListQuery,
    point: GeoPoint | null,
    perPage?: number
  ): Promise<CategoryPage<Product>>;
  /** By number: "PR-000482". */
  product(number: string, point: GeoPoint | null): Promise<Page>;
  seller(vendorId: string): Promise<Seller>;
}

/** With the prices we show. */
export type ShopAdapter = Shop<HomeFeed, ShopProduct, ProductPage>;
/** As the catalog of the backend answers. */
export type CatalogAdapter = Shop<CatalogHomeFeed, CatalogProduct, CatalogProductPage>;

export type { ShopFilters, ShopListQuery };
