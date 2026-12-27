import { Skeleton } from '@kiranamart/ui-web';
import { ProductCardSkeletons } from './product-card-skeleton';
import { GRID } from './product-grid';

const KEYS = ['a', 'b', 'c', 'd', 'e', 'f'];

export function CategorySkeleton() {
  return (
    <div role='status' aria-label='Loading products' className='mx-auto flex max-w-6xl'>
      <div className='flex w-21 shrink-0 flex-col gap-4 border-r px-2 py-4 sm:w-52'>
        {KEYS.map((key) => (
          <div key={key} className='flex flex-col items-center gap-2 sm:flex-row'>
            <Skeleton className='size-12 shrink-0 rounded-full sm:size-10' />
            <Skeleton className='h-2.5 w-12 sm:w-24' />
          </div>
        ))}
      </div>
      <div className='flex min-w-0 flex-1 flex-col gap-4 p-2.5 sm:px-6 sm:py-4'>
        <Skeleton className='h-6 w-40' />
        <Skeleton className='h-3 w-20' />
        <ProductCardSkeletons count={8} className={GRID} />
      </div>
    </div>
  );
}
