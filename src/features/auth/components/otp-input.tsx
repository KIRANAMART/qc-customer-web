'use client';

import { cn } from '@kiranamart/ui-web';
import { useEffect, useEffectEvent, useRef } from 'react';
import { OTP_LENGTH } from '../schemas/otp';

/**
 * Six OTP boxes drawn over ONE real input (autocomplete=one-time-code, numeric keypad), so paste,
 * SMS autofill (iOS/Android) and screen readers just work. Calls onComplete when the 6th digit
 * arrives (typed, pasted or autofilled).
 */
export function OtpInput({
  value,
  onChange,
  onComplete,
  disabled,
  invalid,
  describedBy
}: {
  value: string;
  onChange: (value: string) => void;
  onComplete: (code: string) => void;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!disabled) ref.current?.focus();
  }, [disabled]);

  const onAutoRead = useEffectEvent((code: string) => {
    onChange(code);
    onComplete(code);
  });

  // Android Chrome: read the code from the SMS (WebOTP) when the SMS ends with "@<domain> #<code>".
  useEffect(() => {
    if (disabled || typeof window === 'undefined' || !('OTPCredential' in window)) return;
    const abort = new AbortController();
    navigator.credentials
      .get({ otp: { transport: ['sms'] }, signal: abort.signal } as CredentialRequestOptions)
      .then((credential) => {
        const code = (credential as unknown as { code?: string } | null)?.code;
        if (code && /^\d{6}$/.test(code)) onAutoRead(code);
      })
      .catch(() => {});
    return () => abort.abort();
  }, [disabled]);

  function handle(raw: string) {
    const digits = raw.replace(/\D/g, '').slice(0, OTP_LENGTH);
    onChange(digits);
    if (digits.length === OTP_LENGTH && digits !== value) onComplete(digits);
  }

  const active = Math.min(value.length, OTP_LENGTH - 1);

  return (
    <div className='relative'>
      <div aria-hidden='true' className='grid grid-cols-6 gap-2'>
        {Array.from({ length: OTP_LENGTH }, (_, i) => (
          <div
            key={i}
            data-filled={i < value.length || undefined}
            className={cn(
              'bg-background flex h-12 items-center justify-center rounded-lg border text-xl font-semibold',
              invalid ? 'border-destructive text-destructive' : 'border-input',
              !disabled && !invalid && i === active && 'border-ring ring-ring/50 ring-3',
              disabled && 'opacity-60'
            )}
          >
            {value[i] ?? ''}
          </div>
        ))}
      </div>
      <input
        ref={ref}
        id='otp'
        name='otp'
        aria-label='One-time code'
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        inputMode='numeric'
        autoComplete='one-time-code'
        pattern='\d{6}'
        maxLength={OTP_LENGTH}
        value={value}
        disabled={disabled}
        onChange={(e) => handle(e.target.value)}
        onKeyDown={(e) => {
          // After a wrong code the boxes clear on the next key press (W5.2).
          if (!invalid) return;
          if (/^\d$/.test(e.key)) {
            e.preventDefault();
            handle(e.key);
          } else if (e.key === 'Backspace') {
            e.preventDefault();
            handle('');
          }
        }}
        onPaste={(e) => {
          e.preventDefault();
          handle(e.clipboardData.getData('text'));
        }}
        className='absolute inset-0 h-full w-full cursor-text opacity-0'
      />
    </div>
  );
}
