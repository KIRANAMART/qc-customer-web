'use client';

import { FormAlert } from '@/components/form-alert';
import { cleanWords } from '@/lib/search/words';
import { usePopularWords } from '../api/use-popular-words';
import type { SearchField } from '../hooks/use-search-field';
import { useRecentSearches } from '../hooks/use-recent-searches';
import { PlaceNote } from './place-note';
import { PopularWords } from './popular-words';
import { RecentSearches } from './recent-searches';
import { SearchAnyway } from './search-anyway';
import { SuggestionList } from './suggestion-list';
import { SuggestionSkeleton } from './suggestion-skeleton';

/** What stands under the search field, on the desktop and on the phone (wireframe CAT-W6.1). */
export function SearchPanel({
  field,
  focusField,
  closePanel
}: {
  field: SearchField;
  focusField: () => void;
  closePanel: () => void;
}) {
  const { panel, typed } = field;
  const hasRecent = useRecentSearches().length > 0;
  const popular = usePopularWords(panel.kind === 'start' || panel.kind === 'none');
  const words = cleanWords(typed);

  if (panel.kind === 'list') {
    return (
      <div className='flex flex-col gap-3'>
        <PlaceNote place={panel.place} closePanel={closePanel} />
        <SuggestionList field={field} panel={panel} />
      </div>
    );
  }
  if (panel.kind === 'loading') return <SuggestionSkeleton />;
  return (
    <div className='flex flex-col gap-4'>
      {panel.kind === 'failed' && (
        <>
          <FormAlert tone='warning'>
            <strong>We can&apos;t show suggestions right now.</strong> You can still search.
          </FormAlert>
          <SearchAnyway words={words} />
        </>
      )}
      {panel.kind === 'offline' && (
        <FormAlert>
          <strong>You&apos;re offline.</strong> Check your internet, then search again.
        </FormAlert>
      )}
      {panel.kind === 'none' ? (
        <>
          <p role='status'>No suggestions for &quot;{words}&quot;.</p>
          <SearchAnyway words={words} />
        </>
      ) : (
        <RecentSearches focusField={focusField} />
      )}
      {panel.kind === 'start' && <PopularWords words={popular.slice(0, hasRecent ? 6 : 8)} />}
      {panel.kind === 'none' && <PopularWords words={popular.slice(0, 4)} />}
    </div>
  );
}
