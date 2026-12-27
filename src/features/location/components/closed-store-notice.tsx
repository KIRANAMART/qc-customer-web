'use client';

import { openingText } from '@/lib/location/delivery-text';
import { useLocation } from './location-provider';

/** Strip under the header: inside a service area but outside the hours. The shop works, ordering waits. */
export function ClosedStoreNotice() {
  const { location } = useLocation();
  const delivery = location?.delivery;
  if (delivery?.reason !== 'closed') return null;

  return (
    <div role='status' className='bg-warning/15 border-warning border-b'>
      <p className='mx-auto max-w-6xl px-4 py-2.5 text-sm' suppressHydrationWarning>
        {delivery.closureName && `${delivery.closureName}. `}
        {delivery.nextOpeningAt
          ? `Your store opens ${openingText(delivery.nextOpeningAt)}. You can fill your cart now and order then.`
          : 'Your store is closed right now. You can fill your cart now and order when it opens.'}
      </p>
    </div>
  );
}
