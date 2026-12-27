// GET /api/shop/search/suggestions?q=mil -> words, one category and products while typing.
import type { NextRequest } from 'next/server';
import { readRoute } from '@/lib/api/json-route';
import { getChosenLocation } from '@/lib/location/current-location';
import { getSearch } from '@/lib/search/adapters';
import type { Suggestions } from '@/lib/search/types';
import { wordsFrom } from '../words-from';

export const GET = readRoute(async (req: NextRequest): Promise<Suggestions> =>
  getSearch().suggestions(wordsFrom(req), (await getChosenLocation())?.point ?? null)
);
