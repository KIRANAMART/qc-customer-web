import { AccountPanel } from '@/features/auth/components/account-panel';
import { accountPageMetadata } from '@/features/auth/metadata';
import { requireCustomer } from '@/lib/auth/session';

export const metadata = accountPageMetadata('My account');

// Account page (W5.4): on phones the header avatar opens this; desktop uses the dropdown.
export default async function AccountPage() {
  const customer = await requireCustomer('/account');
  return (
    <div className='mx-auto w-full max-w-[420px] px-4 py-6 sm:py-12'>
      <AccountPanel user={customer} />
    </div>
  );
}
