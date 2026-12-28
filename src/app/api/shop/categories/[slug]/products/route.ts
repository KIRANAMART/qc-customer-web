// GET /api/shop/categories/milk/products?offer=1&page=2 -> one more step of the list ("Show more").
// With count=1 only how many products fit and the filter menu, for the button of the filter sheet.
import type { NextRequest } from 'next/server';
import { readRoute } from '@/lib/api/json-route';
import { ApiError } from '@/lib/api/errors';
import { getChosenLocation } from '@/lib/location/current-location';
import { getCatalog, getShop } from '@/lib/shop/adapters';
import { parseListQuery, withoutCategory } from '@/lib/shop/list-query';
import { isSlug } from '@/lib/shop/paths';
import type { ProductListPage } from '@/lib/shop/types';

export const GET = readRoute(
  async (
    req: NextRequest,
    { params }: { params: Promise<{ slug: string }> }
  ): Promise<ProductListPage> => {
    const { slug } = await params;
    if (!isSlug(slug)) throw new ApiError('NOT_FOUND');
    const query = withoutCategory(parseListQuery(req.nextUrl.searchParams));
    const countOnly = req.nextUrl.searchParams.get('count') === '1';
    const point = (await getChosenLocation())?.point ?? null;
    const answer = countOnly
      ? { ...(await getCatalog().category(slug, query, point, 1)), products: [] }
      : await getShop().category(slug, query, point);
    return {
      products: answer.products,
      page: answer.page,
      lastPage: answer.lastPage,
      total: answer.total,
      filters: answer.filters
    };
  }
);
