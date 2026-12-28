'use client';

import { Button, Skeleton } from '@kiranamart/ui-web';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { FormAlert } from '@/components/form-alert';
import { Icons } from '@/components/icons';
import { isBelowMrp, lowestText } from '@/lib/prices/price-text';
import type { OfferPrice } from '@/lib/prices/types';
import { rupees, unitPriceText } from '@/lib/shop/money';
import type { Offer } from '@/lib/shop/types';
import { DiscountBadge } from '../components/discount-badge';
import { AboutPrice } from './about-price';

/** Price of the chosen size and seller (PRC-W4.1). Read out when another one is chosen. */
export function PriceBlock({ offer }: { offer: Offer }) {
  const router = useRouter();
  const [loading, startLoading] = useTransition();
  if (loading) {
    return (
      <div role='status' aria-label='Loading the price' className='flex min-h-19 flex-col gap-2.5'>
        <Skeleton className='h-7 w-36' />
        <Skeleton className='h-3 w-56' />
        <Skeleton className='h-3 w-40' />
      </div>
    );
  }
  if (!offer.price) {
    return (
      <div className='flex flex-col items-start gap-3'>
        <FormAlert>
          <strong>We couldn't load the price.</strong> Without a price it can't be added.
        </FormAlert>
        <Button
          type='button'
          variant='outline'
          className='h-11 px-5'
          onClick={() => startLoading(() => router.refresh())}
        >
          Try again
        </Button>
      </div>
    );
  }
  return <Loaded price={offer.price} unitText={unitPriceText(offer, offer.price)} />;
}

function Loaded({ price, unitText }: { price: OfferPrice; unitText: string | null }) {
  const [asking, setAsking] = useState(false);
  const { price_paise: paise, mrp_paise: mrp, lowest_price: lowest } = price;
  const below = isBelowMrp(price);
  return (
    <section aria-label='Price'>
      <div aria-live='polite' className='flex flex-col gap-1'>
        <p className='flex flex-wrap items-center gap-x-2.5 gap-y-1'>
          <strong className='text-2xl leading-tight sm:text-3xl'>{rupees(paise)}</strong>
          {mrp !== null && (
            <span className='text-muted-foreground text-sm'>
              MRP {below ? <s>{rupees(mrp)}</s> : rupees(mrp)}
            </span>
          )}
          <DiscountBadge percent={price.off_percent} from={1} />
        </p>
        {below && (
          <p className='flex items-center gap-1 text-sm'>
            <span>
              {lowest ? (
                <>
                  {lowestText(lowest)}: <strong>{rupees(lowest.paise)}</strong>
                </>
              ) : (
                'New at this store. There is no earlier price.'
              )}
            </span>
            <button
              type='button'
              aria-label='About this price'
              aria-haspopup='dialog'
              className='text-muted-foreground focus-visible:ring-ring/50 -my-3 flex size-11 shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-3'
              onClick={() => setAsking(true)}
            >
              <Icons.info />
            </button>
          </p>
        )}
        <p className='text-muted-foreground text-sm'>
          {unitText ? `${unitText}, all taxes included` : 'All taxes included'}
        </p>
      </div>
      <AboutPrice price={price} unitText={unitText} open={asking} onOpenChange={setAsking} />
    </section>
  );
}
