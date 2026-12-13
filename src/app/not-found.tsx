import { buttonVariants } from '@kiranamart/ui-web';
import Link from 'next/link';

export default function NotFound() {
  return (
    <main className='flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center'>
      <h1 className='text-2xl font-bold'>Page not found</h1>
      <p className='text-muted-foreground'>This page does not exist or has moved.</p>
      <Link href='/' className={buttonVariants()}>
        Go to home
      </Link>
    </main>
  );
}
