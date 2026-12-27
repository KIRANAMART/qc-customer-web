import { Skeleton } from '@kiranamart/ui-web';

const WORDS = ['w-32', 'w-24', 'w-40', 'w-28'];
const PRODUCTS = ['a', 'b', 'c'];

export function SuggestionSkeleton() {
  return (
    <div role='status' aria-label='Loading suggestions' className='flex flex-col divide-y'>
      {WORDS.map((width) => (
        <div key={width} className='flex min-h-11 items-center gap-3'>
          <Skeleton className='size-5 rounded-full' />
          <Skeleton className={`h-3 ${width}`} />
        </div>
      ))}
      {PRODUCTS.map((key) => (
        <div key={key} className='flex min-h-15 items-center gap-3'>
          <Skeleton className='size-11 rounded-lg' />
          <div className='flex flex-col gap-2'>
            <Skeleton className='h-3 w-40' />
            <Skeleton className='h-2.5 w-16' />
          </div>
        </div>
      ))}
    </div>
  );
}
