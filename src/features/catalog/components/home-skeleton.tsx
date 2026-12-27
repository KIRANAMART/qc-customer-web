import { Skeleton } from '@kiranamart/ui-web';
import { RailSkeleton } from './rail-skeleton';

const KEYS = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];

export function HomeSkeleton() {
  return (
    <div
      role='status'
      aria-label='Loading the shop'
      className='mx-auto flex max-w-6xl flex-col gap-7 px-4 py-4 sm:py-5'
    >
      <div className='flex flex-col gap-3'>
        <Skeleton className='h-5 w-40' />
        <div className='grid grid-cols-4 gap-2 sm:grid-cols-5 sm:gap-3 lg:grid-cols-7'>
          {KEYS.map((key) => (
            <Skeleton key={key} className='aspect-square w-full rounded-xl' />
          ))}
        </div>
      </div>
      <RailSkeleton />
      <RailSkeleton />
    </div>
  );
}
