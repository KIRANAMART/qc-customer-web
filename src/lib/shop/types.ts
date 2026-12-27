// What the shop pages show (KAN-378). The shapes are the ones of the backend (KAN-372), taken from the
// generated client, so a change there is a type error here. Safe to import in the browser.
import type { components } from '@kiranamart/api-customer';
import type { GeoPoint } from '@/lib/location/types';
import type { ShopFilters, ShopListQuery } from './list-query';

type Schemas = components['schemas'];

export type ShopPlace = Schemas['ShopPlaceResource'];
export type ShopImage = Schemas['ShopImageResource'];
export type MenuCategory = Schemas['MenuCategoryResource'];
export type HomeFeed = Schemas['HomeFeedResource'];
/** A product card. Search results (KAN-379) have the same shape. */
export type ShopProduct = Schemas['ShopProductResource'];
export type ShopSize = Schemas['ShopSizeResource'];
export type Offer = Schemas['OfferResource'];
export type FilterMenu = Schemas['FilterMenuResource'] & {
  /** Only for search results (KAN-379). */
  category?: Schemas['SearchPageResource']['filters']['category'];
};
export type CategoryDetails = Schemas['CategoryPageResource'];
export type ProductPage = Schemas['ProductPageResource'];
export type SizeWithSellers = Schemas['ShopSizeWithSellersResource'];
export type Seller = Schemas['SellerResource'];

/** One step of a product list, for the first page and for "Show more". */
export interface ProductListPage {
  products: ShopProduct[];
  page: number;
  lastPage: number;
  /** With the filters. */
  total: number;
  filters: FilterMenu;
}

export interface CategoryPage extends ProductListPage {
  details: CategoryDetails;
}

/** A category of the whole tree, the same for every city. */
export interface CategoryNode extends MenuCategory {
  children: CategoryNode[];
}

/** `point` null: no location chosen, the backend answers for the main store. */
export interface ShopAdapter {
  home(point: GeoPoint | null): Promise<HomeFeed>;
  categories(): Promise<CategoryNode[]>;
  category(
    slug: string,
    query: ShopListQuery,
    point: GeoPoint | null,
    perPage?: number
  ): Promise<CategoryPage>;
  /** By number: "PR-000482". */
  product(number: string, point: GeoPoint | null): Promise<ProductPage>;
  seller(vendorId: string): Promise<Seller>;
}

export type { ShopFilters, ShopListQuery };
