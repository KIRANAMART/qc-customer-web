'use client';

import { Button } from '@kiranamart/ui-web';
import { FormAlert } from '@/components/form-alert';
import { useLocation } from '@/features/location/components/location-provider';
import type { ProductPage } from '@/lib/shop/types';
import { storeText } from '../components/place-notice';

/** Why it can't be bought here, or for which store the price is. */
export function AvailabilityNote({ product }: { product: ProductPage }) {
  const { location, openPicker } = useLocation();
  const { availability, place } = product;
  if (availability === 'not_sold_here') {
    return (
      <div className='flex flex-col items-start gap-3'>
        <FormAlert tone='warning' className='w-full'>
          <strong>{location ? 'Not sold at your address.' : 'Not sold here right now.'}</strong> We
          may sell it in other areas.
        </FormAlert>
        <Button type='button' variant='outline' className='h-11' onClick={() => openPicker()}>
          {location ? 'Change location' : 'Set location'}
        </Button>
      </div>
    );
  }
  if (availability === 'sold_out') {
    return (
      <FormAlert tone='warning'>
        <strong>Out of stock near you.</strong> No seller has it right now.
      </FormAlert>
    );
  }
  const store = storeText(place);
  if (location || !store) return null;
  return <FormAlert tone='info'>Price for {store}. It can differ at your address.</FormAlert>;
}
