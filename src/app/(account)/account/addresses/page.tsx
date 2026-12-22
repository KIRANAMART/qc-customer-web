import Link from 'next/link';
import { Icons } from '@/components/icons';
import { AddressBook } from '@/features/addresses/components/address-book';
import { AccountNav } from '@/features/auth/components/account-nav';
import { accountPageMetadata } from '@/features/auth/metadata';
import { requireCustomer } from '@/lib/auth/session';

export const metadata = accountPageMetadata('Saved addresses');

// Address book (STR-W4.2). On phones it is reached from /account, on desktop from the side menu.
export default async function AddressesPage() {
  await requireCustomer('/account/addresses');
  return (
    <div className='mx-auto flex w-full max-w-6xl gap-8 px-4 py-4 md:py-8'>
      <AccountNav />
      <div className='min-w-0 flex-1'>
        <div className='mb-4 flex min-h-11 items-center gap-1'>
          <Link
            href='/account'
            aria-label='Back to account'
            className='-ml-3 flex size-11 items-center justify-center md:hidden'
          >
            <Icons.back />
          </Link>
          <h1 className='text-xl font-bold tracking-tight md:text-2xl'>Saved addresses</h1>
        </div>
        <AddressBook />
      </div>
    </div>
  );
}
