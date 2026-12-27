import { PlaceNotice } from '@/features/catalog/components/place-notice';
import type { SearchResult } from '@/lib/search/load';
import type { ShopListQuery } from '@/lib/shop/list-query';
import type { MenuCategory } from '@/lib/shop/types';
import { NoResults } from './no-results';
import { RememberSearch } from './remember-search';
import { SearchBar } from './search-bar';
import { SearchProblem } from './search-problem';
import { SearchResults } from './search-results';

/** The page /search?q= for words that can be searched. */
export function SearchView({
  words,
  result,
  query,
  popular,
  categories
}: {
  words: string;
  result: SearchResult;
  query: ShopListQuery;
  /** Both only needed when there are no results. */
  popular: string[];
  categories: MenuCategory[];
}) {
  if (result.kind !== 'answer') {
    return (
      <>
        <SearchBar words={words} />
        <SearchProblem
          waitSeconds={result.kind === 'too-many' ? result.retryAfter : undefined}
          categories={categories}
        />
      </>
    );
  }
  const { details } = result;
  // With filters that hide everything there are still results for the words.
  const found = details.products > 0;
  return (
    <>
      <SearchBar words={words} />
      <PlaceNotice place={details.place} />
      {found && (
        <RememberSearch words={details.outcome === 'corrected' ? details.searched_for : words} />
      )}
      {found ? (
        // Other words are another page: the heading gets the focus again.
        <SearchResults key={words} words={words} answer={result} query={query} />
      ) : (
        <NoResults
          key={words}
          words={words}
          details={details}
          popular={popular}
          categories={categories}
        />
      )}
    </>
  );
}
