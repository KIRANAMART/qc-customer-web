'use client';

import { Button } from '@kiranamart/ui-web';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';

/** Asks the server for the same page again. */
export function ReloadButton() {
  const router = useRouter();
  const [loading, startLoading] = useTransition();
  return (
    <Button
      type='button'
      variant='outline'
      className='h-11 px-5'
      loading={loading}
      onClick={() => startLoading(() => router.refresh())}
    >
      Try again
    </Button>
  );
}
