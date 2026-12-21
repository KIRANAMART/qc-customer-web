import { redirect } from 'next/navigation';
import { AuthPageCard } from '@/features/auth/components/auth-page-card';
import { LoginFlow } from '@/features/auth/components/login-flow';
import { accountPageMetadata } from '@/features/auth/metadata';
import { safeNextPath } from '@/lib/auth/config';
import { getCurrentCustomer } from '@/lib/auth/session';

export const metadata = accountPageMetadata('Log in');

// /login?next=/checkout&method=email: full-page login for shared links and checkout (W5.1).
export default async function LoginPage({
  searchParams
}: {
  searchParams: Promise<{ next?: string; method?: string }>;
}) {
  const params = await searchParams;
  const next = safeNextPath(params.next);
  if (await getCurrentCustomer()) redirect(next);
  return (
    <AuthPageCard>
      <h1 className='sr-only'>Log in</h1>
      <LoginFlow next={next} initialStep={params.method === 'email' ? 'email' : 'phone'} />
    </AuthPageCard>
  );
}
