'use client';

import { Button, Skeleton } from '@kiranamart/ui-web';
import type { ReactNode } from 'react';
import { FormAlert } from '@/components/form-alert';
import { Icons } from '@/components/icons';
import { deliveryHeadline } from '@/lib/location/delivery-text';
import type { Delivery } from '@/lib/location/types';
import { usePinnedPlace, type PinnedPlace, type PinStart } from '../hooks/use-pinned-place';
import { PinMap } from './pin-map';

function DeliveryNote({ delivery, unservedText }: { delivery: Delivery; unservedText: string }) {
  if (delivery.serviceable) {
    return (
      <FormAlert tone='success'>
        <strong>We deliver here in {delivery.etaMinutes ?? 15} minutes.</strong>
      </FormAlert>
    );
  }
  if (delivery.reason === 'closed') {
    return (
      <FormAlert tone='success'>
        <strong>We deliver here.</strong> The store is closed now. {deliveryHeadline(delivery)}.
      </FormAlert>
    );
  }
  return (
    <FormAlert tone='warning'>
      <strong>We don&apos;t deliver here yet.</strong> {unservedText}
    </FormAlert>
  );
}

function PlaceText({ pinned }: { pinned: PinnedPlace }) {
  const { place } = pinned;
  return (
    <div>
      <strong className='text-base'>{place?.area ?? 'No address found for this point'}</strong>
      {place && (
        <p className='text-muted-foreground text-sm'>
          {[place.city, place.pincode].filter(Boolean).join(' ')}
        </p>
      )}
    </div>
  );
}

/**
 * Map with a fixed pin, the address under it and the delivery check (STR-W4 "Confirm pin").
 * Used by the location picker and by the address form; `renderActions` gives their own buttons.
 */
export function PinStep({
  start,
  unservedText,
  error,
  renderActions
}: {
  start: PinStart;
  /** What the person can do about a place we do not deliver to. */
  unservedText: string;
  error?: ReactNode;
  /** Gets null while the address or the check is still loading. */
  renderActions: (pinned: PinnedPlace | null) => ReactNode;
}) {
  const { point, move, moved, pending, pinned, checkFailed, retry } = usePinnedPlace(start);

  return (
    <div className='flex flex-col gap-4'>
      <PinMap
        centre={point}
        kind={start.kind}
        accuracyMetres={start.accuracyMetres}
        hint={moved ? null : 'Move the map to put the pin on your gate'}
        onMove={move}
      />
      {(pinned || pending) && (
        <div className='flex gap-2.5'>
          <Icons.pin className='size-6' />
          {pinned ? (
            <PlaceText pinned={pinned} />
          ) : (
            <div className='flex flex-col gap-2 pt-1'>
              <Skeleton className='h-3 w-48' />
              <Skeleton className='h-2.5 w-32' />
            </div>
          )}
        </div>
      )}
      {pending && <FormAlert tone='info'>Checking if we deliver here…</FormAlert>}
      {pinned && <DeliveryNote delivery={pinned.delivery} unservedText={unservedText} />}
      {error}
      {checkFailed ? (
        <>
          <FormAlert>
            <strong>We couldn&apos;t check delivery here.</strong> Check your internet and try
            again.
          </FormAlert>
          <Button type='button' className='h-11 w-full' onClick={retry}>
            Try again
          </Button>
        </>
      ) : (
        renderActions(pinned)
      )}
    </div>
  );
}
