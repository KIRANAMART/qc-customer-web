'use client';

import { Button } from '@kiranamart/ui-web';
import { useLocation } from '@/features/location/components/location-provider';
import type { CartQuoteView } from '@/lib/cart/types';
import { hasStore } from '@/lib/location/types';
import { rupees } from '@/lib/shop/money';

/** The way on, with the amount to pay. Fixed at the bottom on the phone, below the bill on desktop. */
export function ContinueButton({
  quote,
  waiting,
  onContinue
}: {
  quote: CartQuoteView | null;
  waiting: boolean;
  onContinue: () => void;
}) {
  const { location, openPicker } = useLocation();
  const noPlace = location === null || !hasStore(location.delivery);
  const blocked = noPlace || waiting ? null : (quote?.blocked ?? null);

  function text(): string {
    if (waiting) return 'Please wait…';
    if (!quote || blocked) return 'Continue';
    if (noPlace) return location ? 'Change location to continue' : 'Set location to continue';
    const amount = rupees(quote.bill.toPayPaise);
    return quote.notice?.needsYes ? `Accept and continue, ${amount}` : `Continue, ${amount}`;
  }

  return (
    <div className='bg-background flex flex-col gap-2 max-md:sticky max-md:bottom-0 max-md:z-10 max-md:-mx-4 max-md:border-t max-md:px-4 max-md:pt-2.5 max-md:pb-[max(1rem,env(safe-area-inset-bottom))]'>
      {blocked && (
        <p id='why-not' className='text-sm font-semibold'>
          {blocked}
        </p>
      )}
      <Button
        type='button'
        className='h-13 w-full text-base font-bold'
        disabled={waiting || quote === null || blocked !== null}
        aria-describedby={blocked ? 'why-not' : undefined}
        onClick={noPlace ? openPicker : onContinue}
      >
        {text()}
      </Button>
    </div>
  );
}
