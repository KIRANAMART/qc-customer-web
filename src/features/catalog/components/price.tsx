import { cn } from '@kiranamart/ui-web';
import { isBelowMrp } from '@/lib/prices/price-text';
import type { OfferPrice } from '@/lib/prices/types';
import { rupees } from '@/lib/shop/money';

/**
 * Price in cards and lists (PRC-W4.1). Wherever an MRP is struck, the lowest price of 30 days stands
 * below it.
 */
export function Price({ price, className }: { price: OfferPrice; className?: string }) {
  const { price_paise: paise, mrp_paise: mrp, lowest_price: lowest } = price;
  if (mrp === null || !isBelowMrp(price)) {
    return <strong className={cn('text-sm', className)}>{rupees(paise)}</strong>;
  }
  return (
    <span className={cn('flex flex-col gap-0.5 text-sm', className)}>
      <span className='flex flex-wrap items-baseline gap-x-1.5'>
        <strong>{rupees(paise)}</strong>
        <s className='text-muted-foreground text-xs'>
          <span className='sr-only'>MRP</span> {rupees(mrp)}
        </s>
      </span>
      <span className='text-muted-foreground text-xs'>
        {lowest ? `30-day low: ${rupees(lowest.paise)}` : 'New here'}
      </span>
    </span>
  );
}
