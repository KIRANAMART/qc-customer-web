'use client';

import { Button, Skeleton, toast } from '@kiranamart/ui-web';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { FormAlert } from '@/components/form-alert';
import { Icons } from '@/components/icons';
import { ResponsiveSheet } from '@/components/responsive-sheet';
import { isApiError } from '@/lib/api/errors';
import type { CustomerAddress } from '@/lib/addresses/types';
import { useAddressList } from '../api/use-address-list';
import { useSetDefaultAddress } from '../api/use-set-default-address';
import { AddressCard } from './address-card';
import { AddressEditor } from './address-editor';
import { DeleteAddress } from './delete-address';
import { LimitNote } from './limit-note';

type Open =
  | { name: 'add' }
  | { name: 'edit'; address: CustomerAddress }
  | { name: 'delete'; address: CustomerAddress };

const GRID = 'grid items-start gap-3 md:grid-cols-2';

/** /account/addresses (STR-W4.2): list in all states, plus the add, edit and delete sheets. */
export function AddressBook() {
  const router = useRouter();
  const { data, isPending, isError, error, isFetching, refetch } = useAddressList();
  const makeDefault = useSetDefaultAddress();
  const [open, setOpen] = useState<Open | null>(null);

  const signedOut = isApiError(error, 'UNAUTHENTICATED');
  useEffect(() => {
    if (signedOut) router.replace('/login?next=%2Faccount%2Faddresses');
  }, [signedOut, router]);

  const addresses = data?.addresses ?? [];
  const full = data !== undefined && addresses.length >= data.limit;

  /** The header shows the chosen address, so it is drawn again after every change. */
  const done = () => {
    setOpen(null);
    router.refresh();
  };

  const add = (
    <Button
      type='button'
      variant='outline'
      className='h-11 w-full sm:w-auto sm:self-start'
      disabled={!data || full}
      onClick={() => setOpen({ name: 'add' })}
    >
      + Add new address
    </Button>
  );

  let content;
  if (isPending) {
    content = (
      <>
        {add}
        <div role='status' className={GRID}>
          <span className='sr-only'>Loading your addresses…</span>
          {[0, 1, 2].map((i) => (
            <div key={i} className='flex flex-col gap-3 rounded-xl border p-4'>
              <Skeleton className='h-4 w-24' />
              <Skeleton className='h-3 w-11/12' />
              <Skeleton className='h-3 w-2/3' />
              <Skeleton className='h-3 w-1/2' />
            </div>
          ))}
        </div>
      </>
    );
  } else if (isError && !data) {
    content = (
      <>
        <FormAlert>Couldn&apos;t load your addresses. Check your internet and try again.</FormAlert>
        <Button
          type='button'
          variant='outline'
          className='h-11 self-start px-4'
          loading={isFetching}
          onClick={() => void refetch()}
        >
          Try again
        </Button>
      </>
    );
  } else if (addresses.length === 0) {
    content = (
      <div className='flex flex-col items-center gap-3 rounded-xl border-2 border-dashed px-5 py-9 text-center'>
        <Icons.pin className='text-muted-foreground size-10' />
        <h2 className='text-lg font-bold'>No saved addresses yet</h2>
        <p className='text-muted-foreground text-sm'>
          Save your home or work once and order faster next time.
        </p>
        <Button type='button' className='h-11 px-4' onClick={() => setOpen({ name: 'add' })}>
          Add new address
        </Button>
      </div>
    );
  } else {
    content = (
      <>
        {add}
        {full && <LimitNote limit={data.limit} />}
        <ul className={GRID}>
          {addresses.map((address) => (
            <li key={address.id}>
              <AddressCard
                address={address}
                busy={makeDefault.isPending}
                onEdit={() => setOpen({ name: 'edit', address })}
                onDelete={() => setOpen({ name: 'delete', address })}
                onMakeDefault={() =>
                  makeDefault.mutate(address.id, {
                    onError: () =>
                      void toast.error("Couldn't change the default address. Try again.")
                  })
                }
              />
            </li>
          ))}
        </ul>
      </>
    );
  }

  return (
    <div className='flex flex-col gap-4'>
      {content}
      <ResponsiveSheet
        open={open !== null}
        onOpenChange={(next) => !next && setOpen(null)}
        className={open?.name === 'delete' ? 'sm:max-w-[460px]' : 'sm:max-w-[600px]'}
      >
        {open?.name === 'delete' && (
          <DeleteAddress
            address={open.address}
            nextDefault={
              open.address.isDefault
                ? (addresses.find((a) => a.id !== open.address.id) ?? null)
                : null
            }
            onCancel={() => setOpen(null)}
            onDeleted={done}
          />
        )}
        {(open?.name === 'add' || open?.name === 'edit') && (
          <AddressEditor
            address={open.name === 'edit' ? open.address : null}
            isFirst={addresses.length === 0}
            onSaved={done}
          />
        )}
      </ResponsiveSheet>
    </div>
  );
}
