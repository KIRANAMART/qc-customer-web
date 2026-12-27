// What the search shows (KAN-379), from the generated client of the backend (KAN-373). Safe to import
// in the browser.
import type { components } from '@kiranamart/api-customer';
import type { GeoPoint } from '@/lib/location/types';
import type { ProductListPage, ShopListQuery } from '@/lib/shop/types';

type Schemas = components['schemas'];

export type SearchDetails = Schemas['SearchPageResource'];
export type Suggestions = Schemas['SuggestionsResource'];
export type SuggestedWord = Suggestions['words'][number];
export type SuggestedCategory = NonNullable<Suggestions['category']>;
export type SuggestedProduct = Schemas['SuggestedProductResource'];
export type MoreProducts = NonNullable<SearchDetails['more']>;

export interface SearchPage extends ProductListPage {
  details: SearchDetails;
}

/** `point` null: no location chosen, the backend answers for the main store. */
export interface SearchAdapter {
  search(
    words: string,
    query: ShopListQuery,
    point: GeoPoint | null,
    perPage?: number
  ): Promise<SearchPage>;
  suggestions(words: string, point: GeoPoint | null): Promise<Suggestions>;
  /** "Popular near you", best first. Can be empty. */
  popularWords(point: GeoPoint | null): Promise<string[]>;
}
