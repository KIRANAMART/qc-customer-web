'use client';

import { Button, toast } from '@kiranamart/ui-web';
import { FormAlert } from '@/components/form-alert';
import { SheetHeading } from '@/components/responsive-sheet';
import { addressName } from '@/lib/addresses/address-text';
import type { CustomerAddress } from '@/lib/addresses/types';
import { isApiError } from '@/lib/api/errors';
import { useDeleteAddress } from '../api/use-delete-address';

/** Always asks, and says which address becomes the default. */
export function DeleteAddress({
  address,
  nextDefault,
  onCancel,
  onDeleted
}: {
  address: CustomerAddress;
  /** Set when the default is deleted and another address takes over. */
  nextDefault: CustomerAddress | null;
  onCancel: () => void;
  onDeleted: () => void;
}) {
  const remove = useDeleteAddress();
  const deleted = () => {
    toast.success('Address deleted');
    onDeleted();
  };

  return (
    <>
      <SheetHeading>Delete {addressName(address)}?</SheetHeading>
      {remove.isError && <FormAlert>Couldn&apos;t delete the address. Try again.</FormAlert>}
      <p className='text-muted-foreground text-sm'>
        {address.house}, {address.buildingStreet}, {address.area}. Past orders keep this address.
        {nextDefault && (
          <>
            {' '}
            <strong className='text-foreground'>{addressName(nextDefault)}</strong> becomes your
            default address.
          </>
        )}
      </p>
      <div className='flex flex-col gap-2 sm:flex-row-reverse sm:justify-start'>
        <Button
          type='button'
          variant='destructive'
          className='h-11 px-4'
          loading={remove.isPending}
          onClick={() =>
            remove.mutate(address.id, {
              onSuccess: deleted,
              // Deleted on another device already: the result is the same.
              onError: (error) => isApiError(error, 'NOT_FOUND') && deleted()
            })
          }
        >
          Delete address
        </Button>
        <Button type='button' variant='outline' className='h-11 px-4' onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </>
  );
}
