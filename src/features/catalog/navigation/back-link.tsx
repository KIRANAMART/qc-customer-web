'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Icons } from '@/components/icons';
import { useShopNavigation } from './shop-navigation';

/** Back to where the customer came from; for a visitor from outside one level up. */
export function BackLink({ parent }: { parent: string }) {
  const router = useRouter();
  const { hasHistory } = useShopNavigation();
  return (
    <Link
      href={parent}
      prefetch={false}
      aria-label='Back'
      className='focus-visible:ring-ring/50 flex size-11 shrink-0 items-center justify-center rounded-lg outline-none focus-visible:ring-3'
      onNavigate={(event) => {
        if (!hasHistory()) return;
        event.preventDefault();
        router.back();
      }}
    >
      <Icons.back />
    </Link>
  );
}
