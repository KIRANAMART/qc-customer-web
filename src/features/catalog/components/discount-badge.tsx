import { cn } from '@kiranamart/ui-web';
import { MIN_OFFER_PERCENT } from '@/lib/shop/product';

/** "10% off", from 5%. */
export function DiscountBadge({ percent, className }: { percent: number; className?: string }) {
  if (percent < MIN_OFFER_PERCENT) return null;
  return (
    <span
      className={cn(
        'bg-discount text-discount-foreground rounded-lg px-2 py-0.5 text-xs font-bold',
        className
      )}
    >
      {percent}% off
    </span>
  );
}
