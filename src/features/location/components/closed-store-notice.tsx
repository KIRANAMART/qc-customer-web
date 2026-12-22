'use client';

import { Button } from '@kiranamart/ui-web';
import { useState } from 'react';
import { Icons } from '@/components/icons';
import { openingText } from '@/lib/location/delivery-text';
import { useLocation } from './location-provider';

/** Inside a service area but outside the hours: the shop works, ordering waits. */
export function ClosedStoreNotice() {
  const { location } = useLocation();
  const [hiddenFor, setHiddenFor] = useState<string | null>(null);
  const delivery = location?.delivery;
  if (delivery?.reason !== 'closed' || hiddenFor === delivery.store?.id) return null;

  return (
    <div
      role='status'
      className='bg-foreground text-background fixed inset-x-4 bottom-4 z-20 mx-auto flex max-w-xl items-center gap-2 rounded-lg py-2 pr-2 pl-4 text-sm'
    >
      <span className='flex-1' suppressHydrationWarning>
        {delivery.closureName && `${delivery.closureName}. `}
        {delivery.nextOpeningAt
          ? `Your store opens ${openingText(delivery.nextOpeningAt)}. You can fill your cart now and order then.`
          : 'Your store is closed right now. You can fill your cart now and order when it opens.'}
      </span>
      <Button
        type='button'
        variant='ghost'
        size='icon-lg'
        aria-label='Hide this message'
        onClick={() => setHiddenFor(delivery.store?.id ?? null)}
      >
        <Icons.close />
      </Button>
    </div>
  );
}
