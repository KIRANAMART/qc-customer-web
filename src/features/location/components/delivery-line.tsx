'use client';

import { cn } from '@kiranamart/ui-web';
import { deliveryHeadline } from '@/lib/location/delivery-text';
import { hasStore, type Delivery } from '@/lib/location/types';

/** "Delivery in 15 minutes" under a saved address. */
export function DeliveryLine({ delivery }: { delivery: Delivery }) {
  return (
    <span
      className={cn(
        'text-xs font-semibold',
        hasStore(delivery) ? 'text-primary' : 'text-destructive'
      )}
    >
      {deliveryHeadline(delivery)}
    </span>
  );
}
