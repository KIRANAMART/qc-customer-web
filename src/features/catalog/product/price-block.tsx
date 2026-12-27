import { DiscountBadge } from '../components/discount-badge';
import { rupees, unitPriceText } from '@/lib/shop/money';
import type { Offer } from '@/lib/shop/types';

/** Price, MRP, discount and price per unit. Read out when another size or seller is chosen. */
export function PriceBlock({ offer, mrpPaise }: { offer: Offer; mrpPaise: number | null }) {
  const unit = unitPriceText(offer);
  return (
    <div aria-live='polite' className='flex flex-col gap-0.5'>
      <p className='flex flex-wrap items-center gap-x-2.5 gap-y-1'>
        <strong className='text-2xl leading-tight sm:text-3xl'>{rupees(offer.price_paise)}</strong>
        {mrpPaise !== null && mrpPaise > offer.price_paise && (
          <span className='text-muted-foreground text-sm'>
            MRP <s>{rupees(mrpPaise)}</s>
          </span>
        )}
        <DiscountBadge percent={offer.off_percent} />
      </p>
      <p className='text-muted-foreground text-sm'>
        {unit ? `${unit}, all taxes included` : 'All taxes included'}
      </p>
    </div>
  );
}
