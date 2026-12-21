import { AuthPageCard } from '@/features/auth/components/auth-page-card';
import { CompleteProfileForm } from '@/features/auth/components/complete-profile-form';
import { accountPageMetadata } from '@/features/auth/metadata';
import { safeNextPath } from '@/lib/auth/config';
import { requireCustomer } from '@/lib/auth/session';

export const metadata = accountPageMetadata('Complete your profile');

// Shown once after the first OTP or Google login (W5.4). Signed-out visitors go to /login.
export default async function CompleteProfilePage({
  searchParams
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const next = safeNextPath((await searchParams).next);
  const customer = await requireCustomer(`/complete-profile?next=${encodeURIComponent(next)}`);
  return (
    <AuthPageCard>
      <h1 className='sr-only'>Complete your profile</h1>
      <CompleteProfileForm next={next} initial={{ name: customer.name, email: customer.email }} />
    </AuthPageCard>
  );
}
