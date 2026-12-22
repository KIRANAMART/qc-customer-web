'use client';

import { Button } from '@kiranamart/ui-web';
import { FormAlert } from '@/components/form-alert';
import { SheetHeading } from '@/components/responsive-sheet';
import { useMap } from '@/features/maps/map-provider';
import { hasStore } from '@/lib/location/types';
import { useSetLocation } from '../api/use-set-location';
import type { PinnedPlace, PinStart } from '../hooks/use-pinned-place';
import { useLocation } from './location-provider';
import { PinStep } from './pin-step';

/** Text for a point the map has no address for: the exact point still works for delivery. */
const NAMELESS = { area: 'Pinned place', city: null, pincode: null };

/** Second step of the picker: is the pin right? Confirm keeps the place. */
export function DeliverHereStep({ start, onBack }: { start: PinStart; onBack: () => void }) {
  const { adapter } = useMap();
  const { locationChanged } = useLocation();
  const setLocation = useSetLocation();

  const confirm = ({ point, place }: PinnedPlace) =>
    setLocation.mutate(
      { point, place: place ?? NAMELESS },
      { onSuccess: ({ location }) => locationChanged(location) }
    );

  return (
    <>
      <SheetHeading onBack={onBack}>
        {adapter ? 'Is the pin on your building?' : 'Is this the right place?'}
      </SheetHeading>
      <PinStep
        start={start}
        unservedText={
          adapter
            ? 'Move the pin, or continue to get a message when we start.'
            : 'Continue to get a message when we start.'
        }
        error={
          setLocation.isError && (
            <FormAlert>
              Couldn&apos;t save your location. Check your internet and try again.
            </FormAlert>
          )
        }
        renderActions={(pinned) => {
          const unserved = pinned !== null && !hasStore(pinned.delivery);
          return (
            <div className='flex flex-col gap-1'>
              <Button
                type='button'
                className='h-11 w-full'
                disabled={!pinned}
                loading={setLocation.isPending}
                onClick={() => pinned && confirm(pinned)}
              >
                {unserved ? 'Continue' : 'Confirm location'}
              </Button>
              {unserved && (
                <Button type='button' variant='link' className='h-11 w-full' onClick={onBack}>
                  Search another address
                </Button>
              )}
            </div>
          );
        }}
      />
    </>
  );
}
