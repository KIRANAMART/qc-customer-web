'use client';

import { Button } from '@kiranamart/ui-web';
import { useEffect, useState } from 'react';
import { Icons } from '@/components/icons';
import { clearRecentSearches, forgetSearch } from '@/lib/search/recent-searches';
import { searchPath } from '@/lib/search/words';
import { SearchLink } from '../field/search-go';
import { useRecentSearches } from '../hooks/use-recent-searches';

const SHOWN = 5;
const UNDO_MS = 6_000;

/** The last searches of this device. Deleted without a question, but with "Undo" for 6 seconds. */
export function RecentSearches({
  focusField
}: {
  /** The pressed button is gone afterwards, so the field gets the focus back. */
  focusField?: () => void;
}) {
  const recent = useRecentSearches();
  const [undo, setUndo] = useState<{ run: () => void } | null>(null);
  useEffect(() => {
    if (!undo) return;
    const timer = setTimeout(() => setUndo(null), UNDO_MS);
    return () => clearTimeout(timer);
  }, [undo]);

  if (undo) {
    return (
      <div className='flex min-h-11 items-center justify-between gap-3 text-sm'>
        <p role='status'>Recent searches cleared.</p>
        <Button
          type='button'
          variant='link'
          className='h-11 px-0'
          onClick={() => {
            focusField?.();
            undo.run();
            setUndo(null);
          }}
        >
          Undo
        </Button>
      </div>
    );
  }
  if (recent.length === 0) return null;
  return (
    <section aria-label='Recent searches'>
      <div className='flex items-center justify-between'>
        <h2 className='font-bold'>Recent searches</h2>
        <Button
          type='button'
          variant='link'
          className='h-11 px-0'
          onClick={() => {
            focusField?.();
            setUndo({ run: clearRecentSearches() });
          }}
        >
          Clear all
        </Button>
      </div>
      <ul className='divide-y'>
        {recent.slice(0, SHOWN).map((words) => (
          <li key={words} className='flex items-center'>
            <SearchLink
              href={searchPath(words)}
              to={{ kind: 'search', words }}
              className='focus-visible:ring-ring/50 flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded outline-none focus-visible:ring-3'
            >
              <Icons.history className='text-muted-foreground' />
              <span className='truncate'>{words}</span>
            </SearchLink>
            <Button
              type='button'
              variant='ghost'
              size='icon-lg'
              className='-mr-3 size-11'
              aria-label={`Remove ${words}`}
              onClick={() => {
                focusField?.();
                forgetSearch(words);
              }}
            >
              <Icons.close className='size-4' />
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
