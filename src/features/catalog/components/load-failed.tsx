'use client';

import { Button } from '@kiranamart/ui-web';
import { useEffect } from 'react';
import { ShopMessage } from './shop-message';

/** Body of the error.tsx files: the backend was not there or answered with an error. */
export function LoadFailed({
  title,
  error,
  retry
}: {
  title: string;
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className='py-16' role='alert'>
      <ShopMessage
        title={title}
        action={
          <Button type='button' className='h-11 px-6' onClick={() => retry()}>
            Try again
          </Button>
        }
      >
        Check your internet and try again.
      </ShopMessage>
    </div>
  );
}
