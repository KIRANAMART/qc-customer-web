import { Badge } from '@kiranamart/ui-web';
import Link from 'next/link';
import { Suspense } from 'react';
import { AccountMenu } from '@/features/auth/components/account-menu';
import { LoginLauncher } from '@/features/auth/components/login-launcher';
import { getCurrentCustomer } from '@/lib/auth/session';

// Top bar of every shopping and account page. Location picker, search and cart come with their modules.
export async function SiteHeader() {
  const customer = await getCurrentCustomer();
  return (
    <header className='bg-background sticky top-0 z-10 border-b'>
      <div className='mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4'>
        <Link href='/' className='text-primary text-xl font-extrabold tracking-tight'>
          KiranaMart
        </Link>
        <div className='flex items-center gap-3'>
          <Badge variant='eta' className='hidden sm:inline-flex'>
            Delivery in minutes
          </Badge>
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
