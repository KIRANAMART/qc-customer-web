import { buttonVariants, cn } from '@kiranamart/ui-web';
import { ShopMessage } from '@/features/catalog/components/shop-message';
import { ActiveFilters } from '@/features/catalog/list/active-filters';
import { ListArea } from '@/features/catalog/list/list-area';
import { ListTools } from '@/features/catalog/list/list-tools';
import { ProductFeed } from '@/features/catalog/list/product-feed';
import { ShopLink } from '@/features/catalog/navigation/shop-link';
import type { LoadedSearch } from '@/lib/search/load';
import { searchPath } from '@/lib/search/words';
import {
  countFilters,
  listQueryString,
  listUrl,
  NO_FILTERS,
  type ShopListQuery
} from '@/lib/shop/list-query';
import { CategoryChips } from './category-chips';
import { MoreRail } from './more-rail';
import { ResultsHeading } from './results-heading';
import { SearchNotes } from './search-notes';

/** For fewer products a filter is more work than looking. */
const ENOUGH_TO_FILTER = 5;
const COUNT_ID = 'search-count';

/** Products for the words (wireframe CAT-W6.2), with the list of the category page. */
export function SearchResults({
  words,
  answer,
  query
}: {
  words: string;
  answer: LoadedSearch;
  query: ShopListQuery;
}) {
  const { kind: _kind, details, loadedAt, ...first } = answer;
  const { outcome, searched_for, products: all, more } = details;
  const path = searchPath(words);
  // "searchPath" is the page, this is our route with the same words.
  const api = `shop${path}`;
  const filtered = countFilters(query.filters) > 0;
  const list = listQueryString(query);
  // Sold out products come last, so a sold out first one means all of them.
  const soldOut = first.page === 1 && !filtered && first.products[0]?.in_stock === false;

  return (
    <div className='mx-auto flex max-w-6xl flex-col gap-3 px-4 py-4 sm:gap-4 sm:py-5'>
      <div className='flex flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between sm:gap-4'>
        <div className='min-w-0'>
          <ResultsHeading countId={COUNT_ID}>
            Results for &quot;{outcome === 'corrected' ? searched_for : words}&quot;
          </ResultsHeading>
          <p id={COUNT_ID} role='status' className='text-muted-foreground text-sm'>
            {first.total} {first.total === 1 ? 'product' : 'products'}
          </p>
        </div>
        {(all >= ENOUGH_TO_FILTER || filtered) && (
          <div className='shrink-0'>
            <ListTools
              search
              path={path}
              api={api}
              query={query}
              menu={first.filters}
              total={first.total}
            />
          </div>
        )}
      </div>
      <SearchNotes words={words} details={details} soldOut={soldOut} />
      {(all >= ENOUGH_TO_FILTER || filtered) && (
        <CategoryChips path={path} query={query} categories={details.filters.category} />
      )}
      <ActiveFilters path={path} query={query} menu={first.filters} />
      <ListArea>
        {first.total > 0 ? (
          <>
            {/* The product names are h3. */}
            <h2 className='sr-only'>Products</h2>
            <ProductFeed
              // Another list starts with its own first page.
              key={`${path}${list}`}
              path={path}
              api={api}
              query={query}
              first={first}
              loadedAt={loadedAt}
            />
          </>
        ) : (
          <ShopMessage
            as='h2'
            title='Nothing matches these filters'
            action={
              <ShopLink
                href={listUrl(path, { ...query, page: 1, filters: NO_FILTERS })}
                to={{ kind: 'list' }}
                className={cn(buttonVariants({ variant: 'outline' }), 'h-11 px-4')}
              >
                Clear all filters
              </ShopLink>
            }
          >
            Take one off, or clear them all to see {all} {all === 1 ? 'product' : 'products'} for
            &quot;{words}&quot;.
          </ShopMessage>
        )}
      </ListArea>
      {more && (
        <div className='pt-4'>
          <MoreRail more={more} />
        </div>
      )}
    </div>
  );
}
