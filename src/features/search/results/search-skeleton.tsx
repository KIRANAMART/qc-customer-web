import { Skeleton } from '@kiranamart/ui-web';
import { ProductCardSkeletons } from '@/features/catalog/components/product-card-skeleton';
import { GRID } from '@/features/catalog/components/product-grid';
import { SearchBar } from './search-bar';

export function SearchSkeleton({ words }: { words: string }) {
  return (
    <>
      <SearchBar words={words} />
      <div
        role='status'
        aria-label='Loading products'
        className='mx-auto flex max-w-6xl flex-col gap-4 px-4 py-5'
      >
        <Skeleton className='h-6 w-52' />
        <Skeleton className='h-3 w-20' />
        <ProductCardSkeletons count={8} className={GRID} />
      </div>
    </>
  );
}
