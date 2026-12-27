'use client';

import { Icons } from '@/components/icons';
import { useLocation } from '@/features/location/components/location-provider';
import { deliveryHeadline } from '@/lib/location/delivery-text';
import type { ChosenLocation } from '@/lib/location/types';
import { BackLink } from '../navigation/back-link';

function shortPlace(location: ChosenLocation | null): string {
  if (!location) return 'Set your location';
  const { delivery, address, place } = location;
  const where = address?.name ?? place.area;
  return delivery.reason === null
    ? `${delivery.etaMinutes ?? 15} minutes to ${where}`
    : `${deliveryHeadline(delivery)}, ${where}`;
}

/**
 * Top bar of category and product pages on the phone. The layout hides the header and footer of the
 * site while a page has this (data-page-bar).
 */
export function PageBar({ title, parent }: { title: string; parent: string }) {
  const { location, openPicker } = useLocation();
  const line = shortPlace(location);
  return (
    <div
      data-page-bar
      className='bg-background sticky top-0 z-10 flex items-center border-b py-1.5 pr-4 pl-1 sm:hidden'
    >
      <BackLink parent={parent} />
      <div className='min-w-0 flex-1'>
        <p className='truncate leading-tight font-bold'>{title}</p>
        <button
          type='button'
          aria-label={`Change delivery location. ${line}`}
          onClick={() => openPicker()}
          className='text-muted-foreground focus-visible:ring-ring/50 flex min-h-6 max-w-full items-center gap-1 rounded text-xs outline-none focus-visible:ring-3'
        >
          <span className='truncate' suppressHydrationWarning>
            {line}
          </span>
          <Icons.down className='size-3' />
        </button>
      </div>
    </div>
  );
}
