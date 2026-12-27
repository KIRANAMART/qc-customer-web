// Search results for the page /search, for the place this visitor chose.
import { cache } from 'react';
import { isApiError } from '@/lib/api/errors';
import { getChosenLocation } from '@/lib/location/current-location';
import { listQueryString, parseListQuery, type ShopListQuery } from '@/lib/shop/list-query';
import { getSearch } from './adapters';
import type { SearchPage } from './types';

export interface LoadedSearch extends SearchPage {
  kind: 'answer';
  /** Tells a page that was loaded anew from the same one in the history of the browser. */
  loadedAt: number;
}

/** Failures are part of the page: it still shows the words and the categories. */
export type SearchResult =
  | LoadedSearch
  | { kind: 'too-many'; retryAfter: number }
  | { kind: 'failed' };

const DEFAULT_WAIT = 20;
const point = async () => (await getChosenLocation())?.point ?? null;

// Arguments of cache() are compared one by one, so the query goes in as text.
const searchBy = cache(async (words: string, query: string): Promise<SearchResult> => {
  try {
    const page = await getSearch().search(
      words,
      parseListQuery(new URLSearchParams(query)),
      await point()
    );
    return { kind: 'answer', ...page, loadedAt: Date.now() };
  } catch (error) {
    if (isApiError(error, 'RATE_LIMITED'))
      return { kind: 'too-many', retryAfter: error.retryAfter ?? DEFAULT_WAIT };
    console.error('search failed', error);
    return { kind: 'failed' };
  }
});
export const loadSearch = (words: string, query: ShopListQuery) =>
  searchBy(words, listQueryString(query));

/** Only an extra: without it the page leaves the block out. */
export const loadPopularWords = async (): Promise<string[]> =>
  getSearch()
    .popularWords(await point())
    .catch(() => []);
