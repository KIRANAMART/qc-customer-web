import { useQuery } from '@tanstack/react-query';
import { useLocation } from '@/features/location/components/location-provider';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { apiFetch } from '@/lib/api/client-fetch';
import { cleanWords, enoughLetters } from '@/lib/search/words';
import type { Suggestions } from '@/lib/search/types';

const PAUSE_MS = 300;
const TIMEOUT_MS = 3_000;

/** One text goes on from the other: "mil", "milk". */
const related = (a: string, b: string) => a.startsWith(b) || b.startsWith(a);

/**
 * Suggestions for what is typed, asked 300 ms after the last key. A new letter cancels the call for
 * the older ones; until the answer comes the old suggestions stay.
 */
export function useSuggestions(typed: string, enabled: boolean) {
  const { location } = useLocation();
  const now = cleanWords(typed).toLowerCase();
  const words = useDebouncedValue(now, PAUSE_MS);
  return useQuery({
    // Another place has other products.
    queryKey: ['search-suggestions', location?.point ?? null, words],
    queryFn: ({ signal }) =>
      apiFetch<Suggestions>(`shop/search/suggestions?${new URLSearchParams({ q: words })}`, {
        signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)])
      }),
    // `related`: after "milk", clear, "egg" nobody wants to see milk again.
    enabled: enabled && enoughLetters(words) && related(now, words),
    placeholderData: (old, oldQuery) =>
      related(String(oldQuery?.queryKey[2] ?? '-'), words) ? old : undefined,
    // The next letter tries again.
    retry: false
  });
}
