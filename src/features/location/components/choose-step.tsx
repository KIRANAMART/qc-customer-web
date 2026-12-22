'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCustomer } from '@/features/auth/components/customer-provider';
import { SavedAddressOptions } from '@/features/addresses/components/saved-address-options';
import type { PinStart } from '../hooks/use-pinned-place';
import { NOT_SERVICEABLE_PATH } from './location-provider';
import { PlaceFinder } from './place-finder';

/** First step of the picker: find a place, or take a saved address. */
export function ChooseStep({
  onFound,
  onChooseAddress,
  choosing,
  onAddAddress
}: {
  onFound: (start: PinStart) => void;
  onChooseAddress: (addressId: string) => void;
  choosing: boolean;
  onAddAddress: (isFirst: boolean) => void;
}) {
  const customer = useCustomer();
  const pathname = usePathname();
  const next = pathname === NOT_SERVICEABLE_PATH ? '/' : pathname;

  return (
    <PlaceFinder onFound={onFound}>
      {customer ? (
        <SavedAddressOptions onChoose={onChooseAddress} choosing={choosing} onAdd={onAddAddress} />
      ) : (
        <p className='text-muted-foreground text-sm'>
          Have an account?{' '}
          <Link
            href={`/login?next=${encodeURIComponent(next)}`}
            className='text-primary font-semibold underline underline-offset-4'
          >
            Log in
          </Link>{' '}
          to use a saved address.
        </p>
      )}
    </PlaceFinder>
  );
}
