import { useQuery } from '@tanstack/react-query';
import { useLocation } from '@/features/location/components/location-provider';
import { apiFetch } from '@/lib/api/client-fetch';

const HOUR = 60 * 60 * 1000;

/** "Popular near you". Empty while it loads and when it fails: then the block is left out. */
export function usePopularWords(enabled: boolean): string[] {
  const { location } = useLocation();
  const { data } = useQuery({
    queryKey: ['search-popular', location?.point ?? null],
    queryFn: ({ signal }) => apiFetch<{ words: string[] }>('shop/search/popular', { signal }),
    enabled,
    staleTime: HOUR,
    retry: false
  });
  return data?.words ?? [];
}
