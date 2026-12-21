import { AuthPageCard } from '@/features/auth/components/auth-page-card';
import { VerifyEmailStatus } from '@/features/auth/components/verify-email-status';
import { accountPageMetadata } from '@/features/auth/metadata';

export const metadata = accountPageMetadata('Confirm email');

// Link from the confirm email: /verify-email?token=... (CUSTOMER_EMAIL_VERIFY_URL in qc-backend).
export default async function VerifyEmailPage({
  searchParams
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token = '' } = await searchParams;
  return (
    <AuthPageCard>
      <h1 className='sr-only'>Confirm email</h1>
      <VerifyEmailStatus token={token} />
    </AuthPageCard>
  );
}
