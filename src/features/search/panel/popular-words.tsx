'use client';

import { Icons } from '@/components/icons';
import { searchPath } from '@/lib/search/words';
import { SearchLink } from '../field/search-go';

/** "Popular near you": what others search most at this store. Nobody can pay to be in it. */
export function PopularWords({ words }: { words: string[] }) {
  if (words.length === 0) return null;
  return (
    <section aria-label='Popular near you' className='flex flex-col gap-2'>
      <h2 className='leading-8 font-bold'>Popular near you</h2>
      <ul className='flex flex-wrap gap-2'>
        {words.map((word) => (
          <li key={word}>
            <SearchLink
              href={searchPath(word)}
              to={{ kind: 'search', words: word }}
              className='focus-visible:ring-ring/50 flex h-10 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium outline-none focus-visible:ring-3'
            >
              <Icons.trending className='text-muted-foreground size-4' />
              {word}
            </SearchLink>
          </li>
        ))}
      </ul>
    </section>
  );
}
