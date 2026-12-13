import { Badge } from '@kiranamart/ui-web';
import Link from 'next/link';

// Top bar of every shopping page. Location picker, search and cart come with their modules.
export function SiteHeader() {
  return (
    <header className='bg-background sticky top-0 z-10 border-b'>
      <div className='mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4'>
        <Link href='/' className='text-primary text-xl font-extrabold tracking-tight'>
          KiranaMart
        </Link>
        <Badge variant='eta'>Delivery in minutes</Badge>
      </div>
    </header>
  );
}
