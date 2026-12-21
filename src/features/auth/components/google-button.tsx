'use client';

import { Button } from '@kiranamart/ui-web';

/** "G" mark. Google's full-colour logo comes with Google Identity Services' own button (IAM-I5). */
function GoogleMark() {
  return (
    <span aria-hidden='true' className='text-base leading-none font-bold'>
      G
    </span>
  );
}

/**
 * "Continue with Google". This ticket is UI only: `getIdToken` comes from Google Identity Services
 * in IAM-I5 (src/lib/google/id-token.ts); until then it fails and the step shows the error state.
 */
export function GoogleButton({
  onClick,
  loading,
  disabled
}: {
  onClick: () => void;
  loading?: boolean;
  disabled?: boolean;
}) {
  return (
    <Button
      type='button'
      variant='outline'
      size='lg'
      className='w-full'
      onClick={onClick}
      loading={loading}
      disabled={disabled}
    >
      <GoogleMark />
      Continue with Google
    </Button>
  );
}
