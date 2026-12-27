import { Skeleton } from '@kiranamart/ui-web';
import type { ShopImage as Image } from '@/lib/shop/types';
import { RailSkeleton } from './rail-skeleton';
import { ShopImage } from './shop-image';

/** Name and picture of the tapped card show at once, the rest is grey. */
export function ProductSkeleton({ preview }: { preview?: { name: string; image: Image | null } }) {
  return (
    <div
      role='status'
      aria-label={preview ? `Loading ${preview.name}` : 'Loading the product'}
      className='mx-auto flex max-w-6xl flex-col gap-6 px-4 py-4 sm:py-5'
    >
      <div className='grid gap-5 sm:grid-cols-2 sm:gap-10 lg:grid-cols-[440px_1fr]'>
        {preview ? (
          <ShopImage image={preview.image} sizes='440px' decorative className='w-full rounded-xl' />
        ) : (
          <Skeleton className='aspect-square w-full rounded-xl' />
        )}
        <div className='flex flex-col gap-4 sm:max-w-[420px]'>
          <Skeleton className='h-3 w-24' />
          {preview ? (
            <p className='text-2xl leading-tight font-bold sm:text-3xl'>{preview.name}</p>
          ) : (
            <Skeleton className='h-7 w-64 max-w-full' />
          )}
          <Skeleton className='h-3 w-32' />
          <div className='grid grid-cols-3 gap-2'>
            <Skeleton className='h-19 rounded-xl' />
            <Skeleton className='h-19 rounded-xl' />
            <Skeleton className='h-19 rounded-xl' />
          </div>
          <Skeleton className='h-8 w-28' />
          <Skeleton className='h-11 w-full' />
        </div>
      </div>
      <RailSkeleton />
    </div>
  );
}
