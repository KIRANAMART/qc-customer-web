'use client';

import { Button, Field, FieldError, FieldLabel, Input } from '@kiranamart/ui-web';
import { useState } from 'react';
import { formatMobileInput, normaliseIndianMobile } from '@/lib/phone/indian-mobile';
import { isAuthApiError } from '../api/auth-api-error';
import type { OtpSent } from '../api/types';
import { useRequestOtp } from '../api/use-request-otp';
import { formatSeconds, useCountdown } from '../hooks/use-countdown';
import { PHONE_MESSAGE } from '../schemas/phone';
import { genericError } from './error-text';
import { FormAlert } from '@/components/form-alert';
import { GoogleButton } from './google-button';
import { OrDivider } from './or-divider';
import { StepHeading } from './step-heading';
import { TermsNote } from './terms-note';

/** W5.1 Login sheet: mobile number, then OTP. Also the way in for Google and email. */
export function PhoneStep({
  initialPhone = '',
  notice,
  googleError,
  googleLoading,
  onSent,
  onGoogle,
  onGoogleError,
  onUseEmail
}: {
  initialPhone?: string;
  /** e.g. "Add your mobile number to finish signing in with Google." */
  notice?: string;
  googleError?: string | null;
  googleLoading?: boolean;
  onSent: (phone: string, sent: OtpSent) => void;
  /** Google Identity Services gave an ID token (KAN-174). */
  onGoogle: (idToken: string) => void;
  onGoogleError: () => void;
  onUseEmail: () => void;
}) {
  const [value, setValue] = useState(formatMobileInput(initialPhone.replace(/^\+91/, '')));
  const [touched, setTouched] = useState(false);
  // The OTP limit is per number: typing another number unlocks Continue.
  const [limit, setLimit] = useState<{ phone: string; until: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const requestOtp = useRequestOtp();

  const digits = value.replace(/\D/g, '');
  const phone = normaliseIndianMobile(digits);
  const invalid = touched && digits.length > 0 && phone === null;
  const limitCountdown = useCountdown(limit?.until);
  const limitLeft = limit && limit.phone === phone ? limitCountdown : 0;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (!phone || requestOtp.isPending) return;
    setError(null);
    setLimit(null);
    try {
      onSent(phone, await requestOtp.mutateAsync(phone));
    } catch (err) {
      if (!isAuthApiError(err)) return setError(genericError('send the OTP', err));
      if (err.code === 'OTP_RESEND_TOO_SOON') {
        // A code was sent less than 30 s ago: go on to it, Resend unlocks after the wait.
        const now = Date.now();
        return onSent(phone, {
          phone,
          expiresAt: new Date(now + 5 * 60_000).toISOString(),
          resendAvailableAt: new Date(now + (err.retryAfter ?? 30) * 1000).toISOString(),
          resendsLeft: 0
        });
      }
      if (['OTP_RESEND_LIMIT', 'OTP_LOCKED', 'RATE_LIMITED'].includes(err.code)) {
        return setLimit({ phone, until: Date.now() + (err.retryAfter ?? 900) * 1000 });
      }
      if (err.code === 'VALIDATION_FAILED') return setError(err.fields.phone ?? PHONE_MESSAGE);
      setError(genericError('send the OTP', err));
    }
  }

  return (
    <form noValidate onSubmit={submit} className='flex flex-col gap-4'>
      <StepHeading title='Log in or sign up'>
        Get groceries delivered in minutes. Enter your mobile number to continue.
      </StepHeading>

      {notice && <FormAlert tone='info'>{notice}</FormAlert>}
      {limitLeft > 0 && (
        <FormAlert>
          Too many OTP requests for this number. Try again in {formatSeconds(limitLeft)}, or use
          email or Google instead.
        </FormAlert>
      )}
      {error && <FormAlert>{error}</FormAlert>}
      {googleError && <FormAlert>{googleError}</FormAlert>}

      <Field data-invalid={invalid}>
        <FieldLabel htmlFor='phone'>Mobile number</FieldLabel>
        <div className='flex items-stretch gap-2'>
          <span
            aria-hidden='true'
            className='border-input bg-muted text-muted-foreground flex items-center rounded-lg border px-3 text-sm'
          >
            +91
          </span>
          <Input
            id='phone'
            name='phone'
            type='tel'
            inputMode='numeric'
            autoComplete='tel-national'
            placeholder='10 digit mobile number'
            aria-describedby={invalid ? 'phone-error' : undefined}
            aria-invalid={invalid || undefined}
            value={value}
            readOnly={requestOtp.isPending}
            onChange={(e) => setValue(formatMobileInput(e.target.value))}
            onBlur={() => setTouched(true)}
            autoFocus
          />
        </div>
        {invalid && <FieldError id='phone-error'>{PHONE_MESSAGE}</FieldError>}
      </Field>

      <Button
        type='submit'
        size='lg'
        className='w-full'
        disabled={digits.length !== 10 || limitLeft > 0}
        loading={requestOtp.isPending}
      >
        {requestOtp.isPending ? 'Sending OTP…' : 'Continue'}
      </Button>

      <OrDivider />

      <GoogleButton
        onIdToken={onGoogle}
        onError={onGoogleError}
        loading={googleLoading}
        disabled={requestOtp.isPending}
      />
      <Button type='button' variant='link' onClick={onUseEmail} disabled={requestOtp.isPending}>
        Use email instead
      </Button>

      <TermsNote />
    </form>
  );
}
