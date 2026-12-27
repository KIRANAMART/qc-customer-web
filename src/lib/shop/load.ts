// Shop data for server components, for the place this visitor chose. cache(): the metadata and the page
// of one request share one call.
import { cache } from 'react';
import { isApiError } from '@/lib/api/errors';
import { getChosenLocation } from '@/lib/location/current-location';
import { getServerShop, getShop } from './adapters';
import { listQueryString, parseListQuery } from './list-query';
import { keepMainCategories } from './main-categories';
import type { CategoryPage, HomeFeed, MenuCategory, ProductPage } from './types';

const point = async () => (await getChosenLocation())?.point ?? null;

/** Null = there is no such page (404). Every other failure is thrown and ends in error.tsx (500). */
async function orNull<T>(load: Promise<T>): Promise<T | null> {
  try {
    return await load;
  } catch (error) {
    if (isApiError(error, 'NOT_FOUND')) return null;
    throw error;
  }
}

export interface HomeData {
  categories: MenuCategory[];
  /** Null = only the categories could be loaded. */
  feed: HomeFeed | null;
}

export async function loadHome(): Promise<HomeData> {
  try {
    const feed = await getShop().home(await point());
    return { categories: feed.categories, feed };
  } catch (error) {
    console.error('home feed failed', error);
    return { categories: await getShop().categories(), feed: null };
  }
}

const keptCategories = keepMainCategories(getServerShop);

/** For "not found" pages, which must work whatever happens. */
export async function loadMainCategories(): Promise<MenuCategory[]> {
  return keptCategories().catch(() => []);
}

export interface LoadedCategory extends CategoryPage {
  /** Tells a page that was loaded anew from the same one in the history of the browser. */
  loadedAt: number;
}

// Arguments of cache() are compared one by one, so the query goes in as text.
const categoryBy = cache(async (slug: string, query: string): Promise<LoadedCategory | null> => {
  const page = await orNull(
    getShop().category(slug, parseListQuery(new URLSearchParams(query)), await point())
  );
  return page && { ...page, loadedAt: Date.now() };
});
export const loadCategory = (slug: string, query: Parameters<typeof listQueryString>[0]) =>
  categoryBy(slug, listQueryString(query));

export const loadProduct = cache(async (number: string): Promise<ProductPage | null> =>
  orNull(getShop().product(number, await point()))
);
