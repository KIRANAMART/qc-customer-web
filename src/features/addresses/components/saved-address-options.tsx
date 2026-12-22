'use client';

import { Button, Skeleton } from '@kiranamart/ui-web';
import { FormAlert } from '@/components/form-alert';
import { DeliveryLine } from '@/features/location/components/delivery-line';
import { OptionRow } from '@/features/location/components/option-row';
import { addressLine, addressName } from '@/lib/addresses/address-text';
import { useAddressList } from '../api/use-address-list';
import { AddressIcon } from './address-icon';
import { LimitNote } from './limit-note';

/** Saved addresses in the location picker: one tap chooses, no map step. */
export function SavedAddressOptions({
  onChoose,
  choosing,
  onAdd
}: {
  onChoose: (addressId: string) => void;
  choosing: boolean;
  onAdd: (isFirst: boolean) => void;
}) {
  const { data, isPending, isError, refetch } = useAddressList();

  if (isPending) {
    return (
      <div role='status' className='flex flex-col gap-3'>
        <span className='sr-only'>Loading your addresses…</span>
        <Skeleton className='h-12 w-full' />
        <Skeleton className='h-12 w-full' />
      </div>
    );
  }
  if (isError && !data) {
    return (
      <FormAlert>
        Couldn&apos;t load your addresses.{' '}
        <button
          type='button'
          className='font-semibold underline underline-offset-4'
          onClick={() => void refetch()}
        >
          Try again
        </button>
      </FormAlert>
    );
  }

  const { addresses, limit } = data;
  const full = addresses.length >= limit;
  return (
    <div className='flex flex-col gap-3'>
      {addresses.length > 0 && (
        <section aria-labelledby='saved-addresses'>
          <h3 id='saved-addresses' className='pb-1 text-sm font-bold'>
            Saved addresses
          </h3>
          <ul className='divide-y'>
            {addresses.map((address) => (
              <li key={address.id}>
                <OptionRow
                  icon={<AddressIcon label={address.label} />}
                  title={addressName(address)}
                  text={addressLine(address)}
                  note={<DeliveryLine delivery={address.delivery} />}
                  disabled={choosing}
                  onClick={() => onChoose(address.id)}
                />
              </li>
            ))}
          </ul>
        </section>
      )}
      <Button
        type='button'
        variant='outline'
        className='h-11 w-full'
        disabled={full || choosing}
        onClick={() => onAdd(addresses.length === 0)}
      >
        + Add new address
      </Button>
      {full && <LimitNote limit={limit} />}
    </div>
  );
}
