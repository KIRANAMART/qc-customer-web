import { cn } from '@kiranamart/ui-web';
import { rupees } from '@/lib/shop/money';

/** Price, and the MRP struck through when it is higher. */
export function Price({
  paise,
  mrpPaise,
  className
}: {
  paise: number;
  mrpPaise: number | null;
  className?: string;
}) {
  return (
    <span className={cn('flex flex-wrap items-baseline gap-x-1.5 text-sm', className)}>
      <strong>{rupees(paise)}</strong>
      {mrpPaise !== null && mrpPaise > paise && (
        <s className='text-muted-foreground text-xs'>
          <span className='sr-only'>MRP</span> {rupees(mrpPaise)}
        </s>
      )}
    </span>
  );
}
