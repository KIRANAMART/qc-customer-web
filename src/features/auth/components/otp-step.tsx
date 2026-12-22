'use client';

import { Button } from '@kiranamart/ui-web';
import { useState } from 'react';
import { formatMobileDisplay } from '@/lib/phone/indian-mobile';
import { isAuthApiError } from '../api/auth-api-error';
import type { OtpSent, SessionResponse } from '../api/types';
import { useRequestOtp } from '../api/use-request-otp';
import { useVerifyOtp } from '../api/use-verify-otp';
import { formatClock, formatSeconds, useCountdown } from '../hooks/use-countdown';
import { BackLink } from './back-link';
import { attemptsLeft, genericError } from './error-text';
import { FormAlert } from '@/components/form-alert';
import { OtpInput } from './otp-input';
import { StepHeading } from './step-heading';

type Problem =
  | { kind: 'wrong'; left: number | null }
  | { kind: 'expired' }
  | { kind: 'locked'; until: number }
  | { kind: 'other'; message: string };

/** W5.2 OTP verification: 6 boxes, auto-submit, resend timer, wrong/expired/locked states. */
export function OtpStep({
  phone,
  sent: initialSent,
  googleLinkToken,
  onBack,
  onSignedIn
}: {
  /** +91XXXXXXXXXX */
  phone: string;
  sent: OtpSent;
  googleLinkToken?: string | null;
  onBack: () => void;
  onSignedIn: (session: SessionResponse) => void;
}) {
  const [sent, setSent] = useState(initialSent);
  const [code, setCode] = useState('');
  const [problem, setProblem] = useState<Problem | null>(null);
  const [done, setDone] = useState(false);
  const verify = useVerifyOtp();
  const resend = useRequestOtp();
  const resendIn = useCountdown(sent.resendAvailableAt);
  const lockedFor = useCountdown(problem?.kind === 'locked' ? problem.until : null);
  const locked = problem?.kind === 'locked' && lockedFor > 0;
  const busy = verify.isPending || done;

  async function submit(value: string) {
    if (value.length !== 6 || busy || locked) return;
    setProblem(null);
    try {
      const session = await verify.mutateAsync({ phone, code: value, googleLinkToken });
      setDone(true);
      onSignedIn(session);
    } catch (err) {
      if (!isAuthApiError(err))
        return setProblem({ kind: 'other', message: genericError('check the code', err) });
      switch (err.code) {
        case 'OTP_INVALID':
          return setProblem({ kind: 'wrong', left: attemptsLeft(err.message) });
        case 'OTP_EXPIRED':
          return setProblem({ kind: 'expired' });
        case 'OTP_LOCKED':
        case 'RATE_LIMITED':
          setCode('');
          return setProblem({ kind: 'locked', until: Date.now() + (err.retryAfter ?? 900) * 1000 });
        default:
          return setProblem({ kind: 'other', message: genericError('check the code', err) });
      }
    }
  }

  async function onResend() {
    setProblem(null);
    setCode('');
    try {
      setSent(await resend.mutateAsync(phone));
    } catch (err) {
      if (
        isAuthApiError(err) &&
        ['OTP_RESEND_LIMIT', 'OTP_LOCKED', 'RATE_LIMITED'].includes(err.code)
      ) {
        return setProblem({ kind: 'locked', until: Date.now() + (err.retryAfter ?? 900) * 1000 });
      }
      if (isAuthApiError(err) && err.code === 'OTP_RESEND_TOO_SOON') {
        return setSent((s) => ({
          ...s,
          resendAvailableAt: new Date(Date.now() + (err.retryAfter ?? 30) * 1000).toISOString()
        }));
      }
      setProblem({ kind: 'other', message: genericError('send a new OTP', err) });
    }
  }

  const lockedAt = problem?.kind === 'locked' ? formatClock(new Date(problem.until)) : '';

  return (
    <form
      noValidate
      className='flex flex-col gap-4'
      onSubmit={(e) => {
        e.preventDefault();
        void submit(code);
      }}
    >
      {!done && <BackLink onClick={onBack}>Change number</BackLink>}
      <StepHeading title='Enter OTP'>
        We sent a 6 digit code to{' '}
        <strong className='text-foreground'>{formatMobileDisplay(phone)}</strong>.{' '}
        {!done && (
          <button
            type='button'
            className='text-primary underline-offset-4 hover:underline'
            onClick={onBack}
          >
            Edit
          </button>
        )}
      </StepHeading>

      {!locked && (
        <OtpInput
          value={code}
          onChange={(v) => {
            setCode(v);
            if (problem?.kind === 'wrong' || problem?.kind === 'other') setProblem(null);
          }}
          onComplete={(v) => void submit(v)}
          disabled={busy}
          invalid={problem?.kind === 'wrong'}
          describedBy='otp-status'
        />
      )}

      <div id='otp-status' aria-live='polite' className='space-y-2'>
        {problem?.kind === 'wrong' && (
          <FormAlert>
            Wrong OTP.
            {problem.left !== null
              ? ` ${problem.left} ${problem.left === 1 ? 'try' : 'tries'} left.`
              : ''}
          </FormAlert>
        )}
        {problem?.kind === 'expired' && (
          <FormAlert>This OTP has expired. Tap Resend OTP to get a new one.</FormAlert>
        )}
        {locked && (
          <FormAlert>
            Too many wrong attempts. For your safety this number is locked for 15 minutes. Try again
            at {lockedAt}, or use email or Google.
          </FormAlert>
        )}
        {problem?.kind === 'other' && <FormAlert>{problem.message}</FormAlert>}
        {done && <FormAlert tone='success'>Verified. Signing you in…</FormAlert>}
      </div>

      {!done && (
        <>
          <Button
            type='submit'
            size='lg'
            className='w-full'
            loading={verify.isPending}
            disabled={code.length !== 6 || locked}
          >
            {verify.isPending ? 'Verifying…' : 'Verify'}
          </Button>
          <div className='text-center text-sm'>
            {locked ? (
              <span className='text-muted-foreground'>Resend available at {lockedAt}</span>
            ) : resendIn > 0 ? (
              <span className='text-muted-foreground'>Resend OTP in {formatSeconds(resendIn)}</span>
            ) : (
              <Button type='button' variant='link' onClick={onResend} loading={resend.isPending}>
                Resend OTP
              </Button>
            )}
          </div>
          <p className='text-muted-foreground text-center text-xs'>
            Didn&apos;t get it? Check the number, or wait for the timer and resend.
          </p>
        </>
      )}
    </form>
  );
}
