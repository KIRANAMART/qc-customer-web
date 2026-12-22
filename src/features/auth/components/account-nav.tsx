'use client';

import { Button, cn } from '@kiranamart/ui-web';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ACCOUNT_LINKS } from './account-links';
import { useSignOut } from './use-sign-out';

/** Side menu of the account pages on desktop; phones use the /account page. */
export function AccountNav() {
  const pathname = usePathname();
  const { signOut, pending } = useSignOut('page');
  const item = 'flex items-center justify-between rounded-lg px-3 py-2.5 text-sm';
  return (
    <nav aria-label='Account' className='hidden w-56 shrink-0 flex-col gap-1 md:flex'>
      {ACCOUNT_LINKS.map((link) =>
        link.ready ? (
          <Link
            key={link.href}
            href={link.href}
            aria-current={pathname === link.href ? 'page' : undefined}
            className={cn(
              item,
              'hover:bg-muted',
              pathname === link.href && 'bg-primary/10 font-semibold'
            )}
          >
            {link.label}
          </Link>
        ) : (
          <span key={link.href} className={cn(item, 'text-muted-foreground')}>
            {link.label} <span className='text-xs'>Soon</span>
          </span>
        )
      )}
      <Button
        type='button'
        variant='ghost'
        className='h-10 justify-start px-3 font-normal'
        loading={pending}
        onClick={() => void signOut()}
      >
        Log out
      </Button>
    </nav>
  );
}
