import { cn } from '@kiranamart/ui-web';
import Link from 'next/link';
import { Suspense } from 'react';
import { AccountMenu } from '@/features/auth/components/account-menu';
import { LoginLauncher } from '@/features/auth/components/login-launcher';
import { LocationButton } from '@/features/location/components/location-button';
import { SearchBox } from '@/features/search/field/search-box';
import { SearchFieldButton } from '@/features/search/field/search-field-button';
import { getCurrentCustomer } from '@/lib/auth/session';

/**
 * Top bar of every shopping and account page. Phones have room for one of the two: shopping pages
 * show the delivery location (STR-W4), account pages the shop name. The search is a field on
 * the desktop and a button that opens its own screen on the phone (KAN-379). The cart comes later.
 */
export async function SiteHeader({ area = 'shop' }: { area?: 'shop' | 'account' }) {
  const customer = await getCurrentCustomer();
  const shop = area === 'shop';
  return (
    <header className='bg-background sticky top-0 z-10 border-b max-sm:group-has-data-page-bar/shop:hidden'>
      <div className='mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:gap-6'>
        <Link
          href='/'
          className={cn(
            'text-primary text-xl font-extrabold tracking-tight',
            shop && 'hidden sm:block'
          )}
        >
          KiranaMart
        </Link>
        <LocationButton className={cn('sm:max-w-56 lg:max-w-xs', !shop && 'hidden sm:flex')} />
        {shop && (
          <Suspense fallback={null}>
            <SearchBox className='hidden min-w-0 flex-1 sm:block' />
          </Suspense>
        )}
        <div className='ml-auto shrink-0'>
          {customer ? (
            <AccountMenu user={customer} />
          ) : (
            <Suspense fallback={null}>
              <LoginLauncher />
            </Suspense>
          )}
        </div>
      </div>
      {shop && (
        <div className='px-4 pb-3 sm:hidden'>
          <SearchFieldButton />
        </div>
      )}
    </header>
  );
}
