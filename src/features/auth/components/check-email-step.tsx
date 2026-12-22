'use client';

import { Button } from '@kiranamart/ui-web';
import { useState } from 'react';
import { useForgotPassword } from '../api/use-forgot-password';
import { useResendVerification } from '../api/use-resend-verification';
import { formatSeconds, useCountdown } from '../hooks/use-countdown';
import { genericError } from './error-text';
import { FormAlert } from '@/components/form-alert';
import { StepHeading } from './step-heading';

const RESEND_AFTER_MS = 60_000;

/** W5.3 "Check your email" after register (confirm link, 24 h) or forgot password (reset link, 30 min). */
export function CheckEmailStep({
  email,
  kind,
  onStartAgain
}: {
  email: string;
  kind: 'verify' | 'reset';
  onStartAgain: () => void;
}) {
  const [resendAt, setResendAt] = useState(() => Date.now() + RESEND_AFTER_MS);
  const [error, setError] = useState<string | null>(null);
  const wait = useCountdown(resendAt);
  const resendVerification = useResendVerification();
  const forgot = useForgotPassword();
  const resend = kind === 'verify' ? resendVerification : forgot;

  return (
    <div className='flex flex-col gap-4'>
      <StepHeading title='Check your email'>
        {kind === 'verify' ? (
          <>
            We sent a verification link to <strong className='text-foreground'>{email}</strong>.
            Open it on this device to finish creating your account. The link works for 24 hours.
          </>
        ) : (
          <>
            If an account exists for <strong className='text-foreground'>{email}</strong>, we sent a
            reset link. It works for 30 minutes, once.
          </>
        )}
      </StepHeading>
      {error && <FormAlert>{error}</FormAlert>}
      <Button
        type='button'
        variant='outline'
        size='lg'
        className='w-full'
        disabled={wait > 0}
        loading={resend.isPending}
        onClick={async () => {
          setError(null);
          try {
            await resend.mutateAsync(email);
            setResendAt(Date.now() + RESEND_AFTER_MS);
          } catch (err) {
            setError(genericError('send the link', err));
          }
        }}
      >
        {wait > 0 ? `Resend link (in ${formatSeconds(wait)})` : 'Resend link'}
      </Button>
      <p className='text-muted-foreground text-center text-sm'>
        Wrong email?{' '}
        <Button type='button' variant='link' className='h-auto px-0' onClick={onStartAgain}>
          Start again
        </Button>
      </p>
    </div>
  );
}
