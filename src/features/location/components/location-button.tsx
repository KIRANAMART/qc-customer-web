'use client';

import { cn } from '@kiranamart/ui-web';
import { Icons } from '@/components/icons';
import { deliveryHeadline } from '@/lib/location/delivery-text';
import { hasStore, type ChosenLocation } from '@/lib/location/types';
import { useLocation } from './location-provider';

/** "Home, 100 Feet Road" for a saved address, else "Indiranagar, Bengaluru". */
export function placeLine({ address, place }: ChosenLocation): string {
  return [address?.name, place.area, address ? null : place.city].filter(Boolean).join(', ');
}

/** Header block: delivery time first, then the place. The whole block opens the picker. */
export function LocationButton({ className }: { className?: string }) {
  const { location, openPicker } = useLocation();
  const headline = location ? deliveryHeadline(location.delivery) : 'Set your location';
  const line = location ? placeLine(location) : 'See what we deliver to you';
  const served = !location || hasStore(location.delivery);

  return (
    <button
      type='button'
      aria-label={`Change delivery location. ${headline}, ${line}`}
      onClick={openPicker}
      className={cn(
        'focus-visible:ring-ring/50 flex min-h-11 min-w-0 items-center gap-2 rounded-lg text-left outline-none focus-visible:ring-3',
        className
      )}
    >
      <Icons.pin className={served ? 'text-primary' : 'text-destructive'} />
      <span className='min-w-0'>
        <span className='block truncate text-base leading-tight font-bold' suppressHydrationWarning>
          {headline}
        </span>
        <span className='text-muted-foreground flex items-center gap-1 text-xs'>
          <span className='truncate'>{line}</span>
          <Icons.down className='size-3' />
        </span>
      </span>
    </button>
  );
}
