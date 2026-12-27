import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getSiteConfig } from '@/config/site';
import { SearchBar } from '@/features/search/results/search-bar';
import { SearchStart } from '@/features/search/results/search-start';
import { SearchView } from '@/features/search/results/search-view';
import { loadPopularWords, loadSearch } from '@/lib/search/load';
import { cleanWords, enoughLetters, searchPath } from '@/lib/search/words';
import { searchMetadata } from '@/lib/seo/shop-metadata';
import { listUrl, parseListQuery, type SearchParams } from '@/lib/shop/list-query';
import { loadMainCategories } from '@/lib/shop/load';

interface Props {
  searchParams: Promise<SearchParams>;
}

const wordsOf = ({ q }: SearchParams) => cleanWords((Array.isArray(q) ? q[0] : q) ?? '');

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  return searchMetadata(getSiteConfig(), wordsOf(await searchParams));
}

export default async function Search({ searchParams }: Props) {
  const params = await searchParams;
  const words = wordsOf(params);
  const query = parseListQuery(params);

  if (!enoughLetters(words)) {
    const [popular, categories] = await Promise.all([loadPopularWords(), loadMainCategories()]);
    return (
      <>
        <SearchBar words={words} />
        <SearchStart tooShort={words !== ''} popular={popular} categories={categories} />
      </>
    );
  }

  const result = await loadSearch(words, query);
  const answered = result.kind === 'answer';
  // ?page=99 of three pages: somebody changed the address, or products are gone.
  if (answered && query.page > result.lastPage) {
    redirect(listUrl(searchPath(words), { ...query, page: 1 }));
  }
  const noResults = answered && result.details.products === 0;
  const [popular, categories] = await Promise.all([
    noResults ? loadPopularWords() : [],
    noResults || !answered ? loadMainCategories() : []
  ]);
  return (
    <SearchView
      words={words}
      result={result}
      query={query}
      popular={popular}
      categories={categories}
    />
  );
}
