// The lines of the suggestion list, in the order of the arrow keys.
import type { Destination } from '@/features/catalog/navigation/shop-navigation';
import type { SuggestedCategory, SuggestedProduct, Suggestions } from '@/lib/search/types';
import { cleanWords, sameWords, searchPath } from '@/lib/search/words';
import { categoryPath, productPath } from '@/lib/shop/paths';

const MAX_OWN = 2;

interface Base {
  key: string;
  href: string;
  to: Destination;
}
export type SearchOption = Base &
  (
    | { kind: 'recent' | 'all'; words: string }
    | { kind: 'word'; words: string; meaningOf: string | null }
    | { kind: 'category'; category: SuggestedCategory }
    | { kind: 'product'; product: SuggestedProduct }
  );

const search = (words: string) =>
  ({ href: searchPath(words), to: { kind: 'search', words } }) as const;

/** Own earlier searches with a word that starts like this. */
export function ownSearches(typed: string, recent: readonly string[]): string[] {
  const wanted = cleanWords(typed).toLowerCase();
  return recent
    .filter((words) => ` ${words.toLowerCase()}`.includes(` ${wanted}`))
    .slice(0, MAX_OWN);
}

export function optionsFor(
  typed: string,
  suggestions: Suggestions,
  recent: readonly string[]
): SearchOption[] {
  const own = ownSearches(typed, recent);
  const { words, category, products } = suggestions;
  const found: SearchOption[] = [
    ...own.map((text) => ({
      kind: 'recent' as const,
      key: `recent ${text}`,
      words: text,
      ...search(text)
    })),
    ...words
      .filter(({ text }) => !own.some((mine) => sameWords(mine, text)))
      .map(({ text, meaning_of }) => ({
        kind: 'word' as const,
        key: `word ${text}`,
        words: text,
        meaningOf: meaning_of,
        ...search(text)
      })),
    ...(category
      ? [
          {
            kind: 'category' as const,
            key: `category ${category.id}`,
            category,
            href: categoryPath(category.slug),
            to: { kind: 'category' as const, slug: category.slug }
          }
        ]
      : []),
    ...products.map((product) => ({
      kind: 'product' as const,
      key: `product ${product.id}`,
      product,
      href: productPath(product.slug),
      to: {
        kind: 'product' as const,
        preview: { name: product.name, image: product.image }
      }
    }))
  ];
  if (found.length === 0) return [];
  const all = cleanWords(typed);
  return [...found, { kind: 'all', key: 'all', words: all, ...search(all) }];
}
