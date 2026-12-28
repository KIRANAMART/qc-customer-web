// GET /api/shop/search?q=milk&offer=1&page=2 -> one more step of the results ("Show more").
// With count=1 only how many products fit and the filter menu, for the button of the filter sheet.
import type { NextRequest } from 'next/server';
import { readRoute } from '@/lib/api/json-route';
import { getChosenLocation } from '@/lib/location/current-location';
import { getCatalogSearch, getSearch } from '@/lib/search/adapters';
import { parseListQuery } from '@/lib/shop/list-query';
import type { ProductListPage } from '@/lib/shop/types';
import { wordsFrom } from './words-from';

export const GET = readRoute(async (req: NextRequest): Promise<ProductListPage> => {
  const words = wordsFrom(req);
  const query = parseListQuery(req.nextUrl.searchParams);
  const countOnly = req.nextUrl.searchParams.get('count') === '1';
  const point = (await getChosenLocation())?.point ?? null;
  const answer = countOnly
    ? { ...(await getCatalogSearch().search(words, query, point, 1)), products: [] }
    : await getSearch().search(words, query, point);
  return {
    products: answer.products,
    page: answer.page,
    lastPage: answer.lastPage,
    total: answer.total,
    filters: answer.filters
  };
});
