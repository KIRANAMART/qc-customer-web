import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client-fetch';
import type { PlaceSearchResult } from '@/lib/places/types';
import { MIN_SEARCH_LETTERS } from '../schemas/place-search';

/** Places for a typed text, from 3 letters. Old results stay until the new ones arrive. */
export function usePlaceSearch(query: string, session: string) {
  return useQuery({
    // Not the session: the same text has the same answer.
    queryKey: ['places', 'search', query],
    queryFn: ({ signal }) =>
      apiFetch<PlaceSearchResult>('places/search', {
        method: 'POST',
        body: { query, session },
        signal
      }),
    enabled: query.length >= MIN_SEARCH_LETTERS,
    placeholderData: keepPreviousData,
    staleTime: 5 * 60_000
  });
}
