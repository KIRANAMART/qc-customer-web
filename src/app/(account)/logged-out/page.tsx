import { buttonVariants } from '@kiranamart/ui-web';
import Link from 'next/link';
import { AuthPageCard } from '@/features/auth/components/auth-page-card';
import { StepHeading } from '@/features/auth/components/step-heading';
import { accountPageMetadata } from '@/features/auth/metadata';

export const metadata = accountPageMetadata('Logged out');

// After "Log out" on the phone account page (W5.4). The guest cart stays on this device.
export default function LoggedOutPage() {
  return (
    <AuthPageCard>
      <div className='flex flex-col gap-4'>
        <h1 className='text-xl font-bold tracking-tight'>You are logged out.</h1>
        <StepHeading title='Your cart is saved on this device'>
          Log in again to see your orders and addresses.
        </StepHeading>
        <Link href='/login' className={buttonVariants({ size: 'lg', className: 'w-full' })}>
          Log in
        </Link>
        <Link
          href='/'
          className={buttonVariants({ variant: 'outline', size: 'lg', className: 'w-full' })}
        >
          Continue shopping
        </Link>
      </div>
    </AuthPageCard>
  );
}
