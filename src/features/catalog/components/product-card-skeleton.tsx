import { Skeleton } from '@kiranamart/ui-web';

export function ProductCardSkeleton() {
  return (
    <div className='flex flex-col gap-2.5 rounded-xl border p-2.5'>
      <Skeleton className='aspect-square w-full rounded-lg' />
      <Skeleton className='h-3 w-4/5' />
      <Skeleton className='h-2.5 w-2/5' />
      <Skeleton className='h-4 w-1/3' />
      <Skeleton className='h-11 w-full sm:h-10' />
    </div>
  );
}

const KEYS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

/** Grey cards in the place of `ProductGrid` or a row. */
export function ProductCardSkeletons({
  count,
  className,
  cardClassName
}: {
  count: number;
  className: string;
  cardClassName?: string;
}) {
  return (
    <div className={className}>
      {KEYS.slice(0, count).map((key) => (
        <div key={key} className={cardClassName}>
          <ProductCardSkeleton />
        </div>
      ))}
    </div>
  );
}
