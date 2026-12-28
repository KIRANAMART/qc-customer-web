// What the search shows (KAN-379), from the generated client of the backend (KAN-373). Safe to import
// in the browser.
import type { components } from '@kiranamart/api-customer';
import type { GeoPoint } from '@/lib/location/types';
import type { CatalogProduct, ProductListPage, ShopListQuery, ShopProduct } from '@/lib/shop/types';

type Schemas = components['schemas'];

export type CatalogSearchDetails = Schemas['SearchPageResource'];
export type CatalogMoreProducts = NonNullable<CatalogSearchDetails['more']>;
export type MoreProducts = Omit<CatalogMoreProducts, 'products'> & { products: ShopProduct[] };
export type SearchDetails = Omit<CatalogSearchDetails, 'more'> & { more: MoreProducts | null };
export type Suggestions = Schemas['SuggestionsResource'];
export type SuggestedWord = Suggestions['words'][number];
export type SuggestedCategory = NonNullable<Suggestions['category']>;
export type SuggestedProduct = Schemas['SuggestedProductResource'];

export interface SearchPage extends ProductListPage {
  details: SearchDetails;
}
/** As the catalog of the backend answers, without the prices we show. */
export interface CatalogSearchPage extends ProductListPage<CatalogProduct> {
  details: CatalogSearchDetails;
}

/** `point` null: no location chosen, the backend answers for the main store. */
interface Search<Page> {
  search(
    words: string,
    query: ShopListQuery,
    point: GeoPoint | null,
    perPage?: number
  ): Promise<Page>;
  suggestions(words: string, point: GeoPoint | null): Promise<Suggestions>;
  /** "Popular near you", best first. Can be empty. */
  popularWords(point: GeoPoint | null): Promise<string[]>;
}

export type SearchAdapter = Search<SearchPage>;
export type CatalogSearchAdapter = Search<CatalogSearchPage>;
