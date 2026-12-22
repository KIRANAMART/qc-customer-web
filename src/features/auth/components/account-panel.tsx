'use client';

import { Button, Card, CardContent } from '@kiranamart/ui-web';
import Link from 'next/link';
import { formatMobileDisplay } from '@/lib/phone/indian-mobile';
import type { CustomerUser } from '../api/types';
import { ACCOUNT_LINKS } from './account-links';
import { displayName } from './initials';
import { useSignOut } from './use-sign-out';

/** /account on phones (W5.4): the same items as the desktop menu, full width. */
export function AccountPanel({ user }: { user: CustomerUser }) {
  const { signOut, pending } = useSignOut('page');
  return (
    <div className='flex flex-col gap-4'>
      <div>
        <h1 className='text-2xl font-bold tracking-tight'>{displayName(user)}</h1>
        {user.phone && (
          <p className='text-muted-foreground text-sm'>{formatMobileDisplay(user.phone)}</p>
        )}
        {!user.phone && user.email && <p className='text-muted-foreground text-sm'>{user.email}</p>}
      </div>
      <Card>
        <CardContent className='p-0'>
          <ul className='divide-y'>
            {ACCOUNT_LINKS.map((link) => (
              <li key={link.href}>
                {link.ready ? (
                  <Link
                    href={link.href}
                    className='hover:bg-muted flex items-center justify-between px-4 py-3 text-sm'
                  >
                    {link.label}
                    <span aria-hidden='true'>›</span>
                  </Link>
                ) : (
                  <span className='text-muted-foreground flex items-center justify-between px-4 py-3 text-sm'>
                    {link.label}
                    <span className='text-xs'>Soon</span>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
      <Button
        variant='outline'
        size='lg'
        className='w-full'
        loading={pending}
        onClick={() => void signOut()}
      >
        Log out
      </Button>
    </div>
  );
}
