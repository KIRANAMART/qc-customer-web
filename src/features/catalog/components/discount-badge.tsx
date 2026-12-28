import { cn } from '@kiranamart/ui-web';
import { MIN_OFFER_PERCENT } from '@/lib/shop/product';

/** "10% off MRP". Null when the backend says that it may not be shown. */
export function DiscountBadge({
  percent,
  from = MIN_OFFER_PERCENT,
  className
}: {
  percent: number | null;
  from?: number;
  className?: string;
}) {
  if (percent === null || percent < from) return null;
  return (
    <span
      className={cn(
        'bg-discount text-discount-foreground rounded-lg px-2 py-0.5 text-xs font-bold',
        className
      )}
    >
      {percent}% off MRP
    </span>
  );
}
