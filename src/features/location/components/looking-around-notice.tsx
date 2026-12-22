'use client';

import { Button } from '@kiranamart/ui-web';
import { usePathname } from 'next/navigation';
import { hasStore } from '@/lib/location/types';
import { NOT_SERVICEABLE_PATH, useLocation } from './location-provider';

/** Strip under the header after "Look around the shop anyway". */
export function LookingAroundNotice() {
  const { location, openPicker } = useLocation();
  const pathname = usePathname();
  if (!location || hasStore(location.delivery) || pathname === NOT_SERVICEABLE_PATH) return null;

  return (
    <div role='status' className='bg-warning/15 border-warning border-b'>
      <div className='mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-1 text-sm'>
        <span>You are looking around. We don&apos;t deliver to {location.place.area} yet.</span>
        <Button
          type='button'
          variant='link'
          className='text-foreground h-11 px-0 font-bold underline'
          onClick={openPicker}
        >
          Change
        </Button>
      </div>
    </div>
  );
}
