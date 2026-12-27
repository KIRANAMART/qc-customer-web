'use client';

import { Button } from '@kiranamart/ui-web';
import { FormAlert } from '@/components/form-alert';
import { storeText } from '@/features/catalog/components/place-notice';
import { useLocation } from '@/features/location/components/location-provider';
import type { ShopPlace } from '@/lib/shop/types';

/** Without a location the suggestions show the prices of the main store. */
export function PlaceNote({ place, closePanel }: { place: ShopPlace; closePanel: () => void }) {
  const { location, openPicker } = useLocation();
  const store = storeText(place);
  if (location || !store) return null;
  return (
    <FormAlert tone='info' className='flex flex-wrap items-center justify-between gap-x-3 py-0.5'>
      <span>Prices are for {store}.</span>
      <Button
        type='button'
        variant='link'
        className='text-foreground h-11 px-0 font-bold underline'
        onClick={() => {
          closePanel();
          openPicker();
        }}
      >
        Set location
      </Button>
    </FormAlert>
  );
}
