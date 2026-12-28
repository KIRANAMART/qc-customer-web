import type { Metadata } from 'next';
import type { SiteConfig } from '@/config/site';
import { isNarrowed, listQueryString, NO_FILTERS, type ShopListQuery } from '@/lib/shop/list-query';
import { searchPath } from '@/lib/search/words';
import { rupees } from '@/lib/shop/money';
import { categoryPath, productPath } from '@/lib/shop/paths';
import { shownSize, sizeText } from '@/lib/shop/product';
import type { CategoryPage, ProductPage } from '@/lib/shop/types';
import { buildMetadata } from './build-metadata';

/**
 * Only the plain list goes into search results. Filtered and sorted ones point to it, page 2 and up
 * stand for themselves, and a category with nothing to buy waits until there is something.
 */
export function categoryMetadata(
  site: SiteConfig,
  page: CategoryPage,
  query: ShopListQuery
): Metadata {
  const { category } = page.details;
  const narrowed = isNarrowed(query);
  const listPage = narrowed ? 1 : query.page;
  const plain = listQueryString({ sort: 'recommended', page: listPage, filters: NO_FILTERS });
  return buildMetadata(site, {
    title: `${category.name}, buy online${listPage > 1 ? `, page ${listPage}` : ''}`,
    description: `Buy ${category.name.toLowerCase()} online from a ${site.name} store near you. See prices, pack sizes and offers, delivered to your door in minutes.`,
    path: `${categoryPath(category.slug)}${plain}`,
    noindex: narrowed || category.products === 0
  });
}

/** Results are for people: search engines should list the category and product pages. */
export function searchMetadata(site: SiteConfig, words: string): Metadata {
  return buildMetadata(site, {
    title: words ? `Results for ${words}` : 'Search',
    path: searchPath(words),
    noindex: true
  });
}

/** Always without ?size= and ?seller=, which show the same product. */
export function productMetadata(site: SiteConfig, product: ProductPage): Metadata {
  const size = shownSize(product);
  const name = size ? `${product.name} ${sizeText(size)}` : product.name;
  const price = size?.seller.price ? ` for ${rupees(size.seller.price.price_paise)}` : '';
  const about = product.description?.replace(/\s+/g, ' ').trim();
  return buildMetadata(site, {
    title: size ? `${name}, price` : name,
    description: shorten(
      `Buy ${name} online${price}, delivered to your door by ${site.name}.${about ? ` ${about}` : ''}`
    ),
    path: productPath(product.slug),
    image: product.image
      ? { url: product.image.sizes.full, alt: product.image.alt_text }
      : undefined
  });
}

/** Search engines show about 160 letters: cut at a word. */
function shorten(text: string, max = 160): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).replace(/\s+\S*$/, '')}…`;
}
