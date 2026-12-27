'use client';

import { buttonVariants, cn } from '@kiranamart/ui-web';
import { Icons } from '@/components/icons';
import { searchPath } from '@/lib/search/words';
import { SearchLink } from '../field/search-go';

/** Without suggestions the results page can still find something: it looks wider. */
export function SearchAnyway({ words }: { words: string }) {
  return (
    <SearchLink
      href={searchPath(words)}
      to={{ kind: 'search', words }}
      className={cn(
        buttonVariants({ variant: 'outline' }),
        'text-primary h-auto min-h-11 gap-2 whitespace-normal'
      )}
    >
      <Icons.search />
      <span className='min-w-0 wrap-break-word'>Search for &quot;{words}&quot;</span>
    </SearchLink>
  );
}
