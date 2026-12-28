// Mock search (KAN-379) for local work and Playwright: the products of the mock shop with simple
// rules in the spirit of the backend (its docs/search.md). Words with a fixed answer:
//   tomoto: corrected to tomato          panner tikka: did you mean paneer
//   aloo, doodh, pyaaz, tamatar: Hindi   red matta rice: not sold near you
//   lactose: all sold out                dragon fruit jam: nothing
//   everything: the whole shop           server error, too many: the backend fails or says 429
import { ApiError } from '@/lib/api/errors';
import {
  applyFilters,
  flat,
  mockPlace,
  menuOf,
  pathTo,
  rangeOf,
  sorted,
  toMenu,
  type Item
} from '@/lib/shop/adapters/mock';
import { CATEGORIES, PRODUCTS, type MockProduct } from '@/lib/shop/adapters/mock-data';
import { countFilters } from '@/lib/shop/list-query';
import { shownSize } from '@/lib/shop/product';
import type { ShopFilters, ShopPlace } from '@/lib/shop/types';
import type {
  CatalogMoreProducts,
  CatalogSearchAdapter,
  CatalogSearchDetails,
  SuggestedProduct
} from '../types';

const PER_PAGE = 24;
const HINDI: Record<string, string> = {
  aloo: 'potato',
  doodh: 'milk',
  pyaaz: 'onion',
  tamatar: 'tomato'
};
const FIXED: Record<string, string> = { tomoto: 'tomato' };
const NEAR: Record<string, string[]> = { panner: ['paneer'] };
const POPULAR = ['milk', 'bread', 'eggs', 'onion', 'curd', 'atta', 'banana', 'paneer'];

const wordsOf = (text: string) => text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
const stem = (word: string) => word.replace(/s$/, '');
const categoryName = (product: MockProduct) => pathTo(product.category).at(-1)?.name ?? '';
const textOf = (product: MockProduct) =>
  wordsOf(`${product.name} ${product.brand ?? ''} ${categoryName(product)}`);

/** "atta 5 kg" -> the words without the size, and the size. */
function readSize(text: string): { words: string[]; size: string | null } {
  const found = /(\d+)\s*(kg|g|l|ml|pieces)\b/i.exec(text);
  return {
    words: wordsOf(found ? text.replace(found[0], ' ') : text),
    size: found ? `${found[1]} ${found[2]!.toLowerCase()}` : null
  };
}

type Fits = (typed: string, word: string) => boolean;
const whole: Fits = (typed, word) => stem(typed) === stem(word);
const start: Fits = (typed, word) => typed.length >= 3 && word.startsWith(typed);

/** All words must fit the name, the brand or the category. */
const fitsAll = (product: MockProduct, words: string[], fits: Fits) =>
  words.every((typed) => textOf(product).some((word) => fits(HINDI[typed] ?? typed, word)));

function find<T extends { source: MockProduct }>(items: T[], words: string[]): T[] {
  if (words.length === 0) return [];
  if (words[0] === 'everything') return items;
  const exact = items.filter(({ source }) => fitsAll(source, words, whole));
  return exact.length > 0 ? exact : items.filter(({ source }) => fitsAll(source, words, start));
}

function withSize(item: Item, label: string | null): Item {
  const size = item.shown.sizes.find((s) => s.label === label);
  return size ? { ...item, shown: { ...item.shown, shown_size_id: size.id } } : item;
}

function categoriesOf(items: Item[], filters: ShopFilters) {
  const slugs = [...new Set(items.map((item) => item.source.category))];
  if (slugs.length < 2) return [];
  const others = applyFilters(items, filters, 'category');
  return slugs
    .map((value) => ({
      value,
      label: pathTo(value).at(-1)?.name ?? value,
      count: others.filter((item) => item.source.category === value).length
    }))
    .toSorted((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

function moreFor(
  reason: CatalogMoreProducts['reason'],
  like: MockProduct,
  place: ShopPlace,
  without: Item[]
): CatalogMoreProducts | null {
  const path = pathTo(like.category);
  if (path[0]?.slug === 'basic-medicines') return null;
  const shown = new Set(without.map((item) => item.source));
  for (const node of path.toReversed()) {
    const products = rangeOf(place, node)
      .filter((item) => item.shown.in_stock && !shown.has(item.source))
      .slice(0, 12)
      .map((item) => item.shown);
    if (products.length >= 4)
      return { reason, category: { name: node.name, slug: node.slug }, products };
  }
  return null;
}

function failFor(text: string) {
  const words = text.toLowerCase();
  if (words === 'server error')
    throw new ApiError('SERVER_ERROR', { message: 'The server could not be reached.' });
  if (words === 'too many') throw new ApiError('RATE_LIMITED', { retryAfter: 20 });
}

export const mockSearch: CatalogSearchAdapter = {
  async search(text, { sort, page, filters }, point, perPage = PER_PAGE) {
    failFor(text);
    const place = mockPlace(point);
    const range = rangeOf(place, null);
    const { words: typed, size } = readSize(text);
    let words = typed;
    let items = find(range, words);
    let outcome: CatalogSearchDetails['outcome'] = 'found';
    let near: string[] = [];
    const elsewhere = find(
      PRODUCTS.map((source) => ({ source })),
      words
    )[0]?.source;
    if (items.length === 0 && elsewhere) outcome = 'not_sold_here';
    else if (items.length === 0) {
      words = typed.map((word) => FIXED[word] ?? word);
      items = find(range, words);
      near = typed.flatMap((word) => NEAR[word] ?? []);
      outcome = items.length > 0 ? 'corrected' : near.length > 0 ? 'did_you_mean' : 'nothing';
    }
    items = sorted(
      items.map((item) => withSize(item, size)),
      'recommended'
    );
    const found = sorted(applyFilters(items, filters), sort);
    const menu = { ...menuOf(items, filters), category: categoriesOf(items, filters) };
    const plain = page === 1 && countFilters(filters) === 0;
    const first = items[0];
    let more: CatalogMoreProducts | null = null;
    if (plain && outcome === 'not_sold_here' && elsewhere)
      more = moreFor('similar', elsewhere, place, []);
    else if (plain && first && !first.shown.in_stock)
      more = moreFor('in_stock', first.source, place, items);
    else if (plain && first && items.length < 5)
      more = moreFor('same_category', first.source, place, items);
    return {
      products: found.slice((page - 1) * perPage, page * perPage).map((item) => item.shown),
      page,
      lastPage: Math.max(1, Math.ceil(found.length / perPage)),
      total: found.length,
      filters: menu,
      details: {
        place,
        outcome,
        searched_for: [...words, ...(size ? [size] : [])].join(' '),
        did_you_mean: near,
        meanings:
          items.length > 0
            ? words.flatMap((word) => (HINDI[word] ? [{ word, means: HINDI[word] }] : []))
            : [],
        size:
          size && first
            ? { label: size, found: items.some((item) => shownSize(item.shown)?.label === size) }
            : null,
        products: items.length,
        filters: menu,
        more
      }
    };
  },

  async suggestions(text, point) {
    failFor(text);
    const place = mockPlace(point);
    const range = rangeOf(place, null);
    const typed = wordsOf(text);
    const words = typed.map((word) => HINDI[word] ?? FIXED[word] ?? word);
    const hindi = typed.find((word) => HINDI[word]);
    const starts = (name: string) =>
      words.every((typedWord) => wordsOf(name).some((word) => word.startsWith(typedWord)));
    const items = range
      .filter((item) => starts(`${item.source.name} ${item.source.brand ?? ''}`))
      .toSorted((a, b) => Number(b.shown.in_stock) - Number(a.shown.in_stock));
    const names = items.map((item) => item.source.name.toLowerCase());
    const popular = POPULAR.filter((word) => word.startsWith(words.join(' ')));
    const node = flat(CATEGORIES).find((c) => starts(c.name) && rangeOf(place, c).length > 0);
    return {
      place,
      did_you_mean: typed.some((word) => FIXED[word]) && items.length > 0,
      words: [...new Set([...popular, ...names])]
        .slice(0, 5)
        .map((word, i) => ({ text: word, meaning_of: i === 0 ? (hindi ?? null) : null })),
      category: node
        ? {
            id: toMenu(node).id,
            name: node.name,
            slug: node.slug,
            parent: pathTo(node.slug).at(-2)?.name ?? null
          }
        : null,
      products: items.slice(0, 3).map(({ shown }): SuggestedProduct => {
        const size = shownSize(shown);
        const { id, number, slug, name, brand, sold_as, food_type, image, in_stock } = shown;
        return {
          id,
          number,
          slug,
          name,
          brand,
          sold_as,
          food_type,
          image,
          in_stock,
          size_label: size?.label ?? null,
          price_paise: size?.seller.price_paise ?? null
        };
      })
    };
  },

  popularWords: async () => POPULAR
};
