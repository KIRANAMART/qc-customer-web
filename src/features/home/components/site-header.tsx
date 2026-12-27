import { cn } from '@kiranamart/ui-web';
import Link from 'next/link';
import { Suspense } from 'react';
import { AccountMenu } from '@/features/auth/components/account-menu';
import { LoginLauncher } from '@/features/auth/components/login-launcher';
import { LocationButton } from '@/features/location/components/location-button';
import { getCurrentCustomer } from '@/lib/auth/session';

/**
 * Top bar of every shopping and account page. Phones have room for one of the two: shopping pages
 * show the delivery location (STR-W4), account pages the shop name. Search and cart come later.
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
        <LocationButton className={cn('sm:max-w-xs', !shop && 'hidden sm:flex')} />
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
    </header>
  );
}
