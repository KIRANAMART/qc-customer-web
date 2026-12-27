// GET /api/shop/search/popular -> "Popular near you", at most 8 words.
import { readRoute } from '@/lib/api/json-route';
import { getChosenLocation } from '@/lib/location/current-location';
import { getSearch } from '@/lib/search/adapters';

export const GET = readRoute(async (): Promise<{ words: string[] }> => ({
  words: await getSearch().popularWords((await getChosenLocation())?.point ?? null)
}));
