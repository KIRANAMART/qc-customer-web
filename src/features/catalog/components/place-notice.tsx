'use client';

import { Button } from '@kiranamart/ui-web';
import { useLocation } from '@/features/location/components/location-provider';
import type { ShopPlace } from '@/lib/shop/types';

/** "Indiranagar, Bengaluru" of the store whose prices are shown. */
export const storeText = ({ store, city }: ShopPlace) =>
  [store?.name, city?.name].filter(Boolean).join(', ');

/** Strip above the products: whose prices these are, or that only local shops deliver. */
export function PlaceNotice({ place }: { place: ShopPlace }) {
  const { location, openPicker } = useLocation();
  const store = storeText(place);
  if (place.kind === 'delivers' && !place.store) {
    return <Strip>Local shops deliver to you. Each brings its own orders.</Strip>;
  }
  if (location || !store) return null;
  return (
    <Strip>
      <span>Prices are for {store}. Set your location to see yours.</span>
      <Button
        type='button'
        variant='link'
        className='text-foreground h-11 shrink-0 px-0 font-bold underline'
        onClick={openPicker}
      >
        Set location
      </Button>
    </Strip>
  );
}

function Strip({ children }: { children: React.ReactNode }) {
  return (
    <div role='status' className='bg-info/10 border-info/30 border-b'>
      <div className='mx-auto flex min-h-11 max-w-6xl items-center justify-between gap-3 px-4 py-1 text-sm'>
        {children}
      </div>
    </div>
  );
}
