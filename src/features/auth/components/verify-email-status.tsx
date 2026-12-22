'use client';

import { buttonVariants, Spinner } from '@kiranamart/ui-web';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { isAuthApiError } from '../api/auth-api-error';
import { useVerifyEmail } from '../api/use-verify-email';
import { genericError } from './error-text';
import { FormAlert } from '@/components/form-alert';
import { StepHeading } from './step-heading';

/** Opened from the confirm email (link valid 24 h): confirms once, then offers email login. */
export function VerifyEmailStatus({ token }: { token: string }) {
  const verify = useVerifyEmail();
  const started = useRef(false);
  const [state, setState] = useState<'checking' | 'done' | 'invalid' | 'error'>(
    token ? 'checking' : 'invalid'
  );
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token || started.current) return;
    started.current = true;
    verify
      .mutateAsync(token)
      .then(() => setState('done'))
      .catch((err: unknown) => {
        if (
          isAuthApiError(err) &&
          (err.code === 'LINK_INVALID' || err.code === 'VALIDATION_FAILED')
        ) {
          setState('invalid');
        } else {
          setError(genericError('confirm your email', err));
          setState('error');
        }
      });
  }, [token, verify]);

  if (state === 'checking') {
    return (
      <div role='status' className='flex items-center gap-2'>
        <Spinner /> Confirming your email…
      </div>
    );
  }
  return (
    <div className='flex flex-col gap-4'>
      {state === 'done' && (
        <StepHeading title='Email confirmed'>
          Your account is ready. Log in with your email and password.
        </StepHeading>
      )}
      {state === 'invalid' && (
        <StepHeading title='Link expired'>
          This link is invalid or has expired. Log in with email to get a new one.
        </StepHeading>
      )}
      {state === 'error' && <FormAlert>{error}</FormAlert>}
      <Link
        href='/login?method=email'
        className={buttonVariants({ size: 'lg', className: 'w-full' })}
      >
        Log in with email
      </Link>
    </div>
  );
}
