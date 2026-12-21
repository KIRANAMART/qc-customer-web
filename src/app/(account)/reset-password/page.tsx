import { AuthPageCard } from '@/features/auth/components/auth-page-card';
import { ResetPasswordForm } from '@/features/auth/components/reset-password-form';
import { accountPageMetadata } from '@/features/auth/metadata';

export const metadata = accountPageMetadata('Reset password');

// Link from the reset email: /reset-password?token=... (CUSTOMER_PASSWORD_RESET_URL in qc-backend).
export default async function ResetPasswordPage({
  searchParams
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token = '' } = await searchParams;
  return (
    <AuthPageCard>
      <h1 className='sr-only'>Reset password</h1>
      <ResetPasswordForm token={token} />
    </AuthPageCard>
  );
}
