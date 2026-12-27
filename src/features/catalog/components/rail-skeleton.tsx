import { Skeleton } from '@kiranamart/ui-web';
import { ProductCardSkeletons } from './product-card-skeleton';

export function RailSkeleton() {
  return (
    <div className='flex flex-col gap-2.5 overflow-hidden'>
      <Skeleton className='my-2 h-5 w-40' />
      <ProductCardSkeletons
        count={7}
        className='flex gap-2.5 sm:gap-3'
        cardClassName='w-[142px] shrink-0 sm:w-[172px]'
      />
    </div>
  );
}
