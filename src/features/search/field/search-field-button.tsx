'use client';

import { cn } from '@kiranamart/ui-web';
import { Icons } from '@/components/icons';
import { PLACEHOLDER } from './search-input';
import { useOpenSearch } from './search-screen-provider';

/** Looks like the field, on the phone: opens the search screen. */
export function SearchFieldButton({ words = '' }: { words?: string }) {
  const openSearch = useOpenSearch();
  return (
    <button
      type='button'
      aria-haspopup='dialog'
      // With the text one can see, for people who use their voice.
      aria-label={`Search products, ${words ? `now: ${words}` : PLACEHOLDER}`}
      onClick={() => openSearch(words)}
      className='border-input focus-visible:ring-ring/50 flex h-11 w-full min-w-0 items-center gap-2 rounded-lg border px-3 text-left outline-none focus-visible:ring-3'
    >
      <Icons.search className='text-muted-foreground' />
      <span className={cn('truncate', !words && 'text-muted-foreground')}>
        {words || PLACEHOLDER}
      </span>
    </button>
  );
}
