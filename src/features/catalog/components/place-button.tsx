'use client';

import { cn } from '@kiranamart/ui-web';
import { Icons } from '@/components/icons';
import { useLocation } from '@/features/location/components/location-provider';
import { deliveryHeadline } from '@/lib/location/delivery-text';
import type { ChosenLocation } from '@/lib/location/types';

function shortPlace(location: ChosenLocation | null): string {
  if (!location) return 'Set your location';
  const { delivery, address, place } = location;
  const where = address?.name ?? place.area;
  return delivery.reason === null
    ? `${delivery.etaMinutes ?? 15} minutes to ${where}`
    : `${deliveryHeadline(delivery)}, ${where}`;
}

/** The delivery place in one line, for the bars of the phone. Opens the picker. */
export function PlaceButton({ className }: { className?: string }) {
  const { location, openPicker } = useLocation();
  const line = shortPlace(location);
  return (
    <button
      type='button'
      aria-label={`Change delivery location. ${line}`}
      onClick={() => openPicker()}
      className={cn(
        'text-muted-foreground focus-visible:ring-ring/50 flex max-w-full items-center gap-1 rounded outline-none focus-visible:ring-3',
        className
      )}
    >
      <span className='truncate' suppressHydrationWarning>
        {line}
      </span>
      <Icons.down className='size-3' />
    </button>
  );
}
