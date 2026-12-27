'use client';

import { CategoryGrid } from '@/features/catalog/components/category-grid';
import type { MenuCategory } from '@/lib/shop/types';
import { PopularWords } from '../panel/popular-words';
import { RecentSearches } from '../panel/recent-searches';
import { ResultsHeading } from './results-heading';

/** /search without words, or with one letter only. */
export function SearchStart({
  tooShort,
  popular,
  categories
}: {
  tooShort: boolean;
  popular: string[];
  categories: MenuCategory[];
}) {
  return (
    <div className='mx-auto flex max-w-6xl flex-col gap-6 px-4 py-5'>
      <div className='flex flex-col gap-1'>
        <ResultsHeading>What are you looking for?</ResultsHeading>
        {tooShort && <p className='text-muted-foreground'>Type at least 2 letters.</p>}
      </div>
      <RecentSearches />
      <PopularWords words={popular} />
      <CategoryGrid categories={categories} />
    </div>
  );
}
