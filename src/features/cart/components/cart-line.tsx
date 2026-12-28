import { cn, Skeleton } from '@kiranamart/ui-web';
import type { CartLineView } from '@/lib/cart/types';
import { rupees } from '@/lib/shop/money';
import { RemoveButton } from './remove-button';

/** One item with the amounts of the bill. Without a bill only the item and its number. */
export function CartLine({
  line,
  loading,
  locked,
  onRemove
}: {
  line: CartLineView;
  loading: boolean;
  locked: boolean;
  onRemove: () => void;
}) {
  const { name, problem, priceChange: change, totalPaise, mrpTotalPaise } = line;
  return (
    <li className='flex items-center gap-3 py-3'>
      <span className='flex min-w-0 flex-1 flex-col'>
        <span className='font-semibold'>{name}</span>
        <span className='text-muted-foreground text-sm'>
          {line.size}, {line.quantity} x
        </span>
        {line.sellerName && (
          <span className='text-muted-foreground text-sm'>From {line.sellerName}</span>
        )}
        {change && !loading && (
          <span className={cn('text-sm font-semibold', !change.higher && 'text-primary')}>
            {change.higher ? 'Now' : 'Cheaper, now'} {rupees(change.nowPaise)}, was{' '}
            {rupees(change.wasPaise)}
          </span>
        )}
        {problem && <span className='text-destructive text-sm font-semibold'>{problem}</span>}
      </span>
      {loading ? (
        <Skeleton className='h-4 w-12' />
      ) : (
        totalPaise !== null && (
          <span className='flex flex-col items-end'>
            <strong>{rupees(totalPaise)}</strong>
            {mrpTotalPaise !== null && (
              <s className='text-muted-foreground text-sm'>
                <span className='sr-only'>MRP </span>
                {rupees(mrpTotalPaise)}
              </s>
            )}
          </span>
        )
      )}
      {problem && <RemoveButton name={name} disabled={locked} onClick={onRemove} />}
    </li>
  );
}
