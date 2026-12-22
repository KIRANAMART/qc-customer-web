'use client';

import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@kiranamart/ui-web';
import Link from 'next/link';
import { formatMobileDisplay } from '@/lib/phone/indian-mobile';
import type { CustomerUser } from '../api/types';
import { ACCOUNT_LINKS } from './account-links';
import { displayName, initialsOf } from './initials';
import { useSignOut } from './use-sign-out';

function Avatar({ user }: { user: CustomerUser }) {
  return (
    <span
      aria-hidden='true'
      className='bg-primary text-primary-foreground flex size-8 items-center justify-center rounded-full text-xs font-bold'
    >
      {initialsOf(user)}
    </span>
  );
}

/** Header account entry (W5.4): desktop dropdown under the avatar, phone -> /account page. */
export function AccountMenu({ user }: { user: CustomerUser }) {
  const { signOut, pending } = useSignOut('stay');
  const label = `Account: ${displayName(user)}`;

  return (
    <>
      <Link href='/account' aria-label={label} className='sm:hidden'>
        <Avatar user={user} />
      </Link>
      <div className='hidden sm:block'>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button variant='ghost' size='icon-lg' aria-label={label} className='rounded-full' />
            }
          >
            <Avatar user={user} />
          </DropdownMenuTrigger>
          <DropdownMenuContent align='end' className='min-w-56'>
            <DropdownMenuGroup>
              <DropdownMenuLabel>
                <span className='text-foreground block font-semibold'>{displayName(user)}</span>
                {user.phone && (
                  <span className='text-muted-foreground block text-xs'>
                    {formatMobileDisplay(user.phone)}
                  </span>
                )}
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              {ACCOUNT_LINKS.map((link) => (
                <DropdownMenuItem
                  key={link.href}
                  disabled={!link.ready}
                  render={
                    link.ready ? <Link href={link.href} aria-label={link.label} /> : undefined
                  }
                >
                  {link.label}
                  {!link.ready && (
                    <span className='text-muted-foreground ml-auto text-xs'>Soon</span>
                  )}
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant='destructive'
              disabled={pending}
              onClick={() => void signOut()}
            >
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </>
  );
}
