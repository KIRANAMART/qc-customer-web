'use client';

import { Button, useAppForm } from '@kiranamart/ui-web';
import { useState } from 'react';
import { isAuthApiError } from '../api/auth-api-error';
import type { SessionResponse } from '../api/types';
import { useEmailLogin } from '../api/use-email-login';
import { useResendVerification } from '../api/use-resend-verification';
import { formatSeconds } from '../hooks/use-countdown';
import { emailLoginSchema, type EmailLoginInput } from '../schemas/email-login';
import { BackLink } from './back-link';
import { genericError } from './error-text';
import { FormAlert } from '@/components/form-alert';
import { PasswordField } from './password-field';
import { StepHeading } from './step-heading';

type Problem = { kind: 'not-verified'; email: string } | { kind: 'message'; text: string };

/** W5.3 Log in with email (+ links to register and forgot password). */
export function EmailLoginStep({
  initialEmail = '',
  notice,
  onBack,
  onRegister,
  onForgot,
  onSignedIn
}: {
  initialEmail?: string;
  notice?: string;
  onBack: () => void;
  onRegister: () => void;
  onForgot: (email: string) => void;
  onSignedIn: (session: SessionResponse) => void;
}) {
  const [problem, setProblem] = useState<Problem | null>(null);
  const [resent, setResent] = useState(false);
  const login = useEmailLogin();
  const resend = useResendVerification();

  const form = useAppForm({
    defaultValues: { email: initialEmail, password: '' } as EmailLoginInput,
    validators: { onSubmit: emailLoginSchema },
    onSubmit: async ({ value }) => {
      setProblem(null);
      const input = emailLoginSchema.parse(value);
      try {
        onSignedIn(await login.mutateAsync(input));
      } catch (err) {
        if (!isAuthApiError(err))
          return setProblem({ kind: 'message', text: genericError('sign you in', err) });
        if (err.code === 'EMAIL_NOT_VERIFIED')
          return setProblem({ kind: 'not-verified', email: input.email });
        if (err.code === 'INVALID_CREDENTIALS') {
          // Same text for an unknown email (no account hints). 5 failures lock for 15 minutes.
          return setProblem({
            kind: 'message',
            text: 'Email or password is wrong. 5 wrong tries lock login for 15 minutes.'
          });
        }
        if (err.code === 'ACCOUNT_LOCKED' || err.code === 'RATE_LIMITED') {
          const wait = formatSeconds(err.retryAfter ?? 900);
          return setProblem({
            kind: 'message',
            text: `Too many wrong tries. Try again in ${wait}, or reset your password.`
          });
        }
        if (err.code === 'ACCOUNT_DISABLED') {
          return setProblem({
            kind: 'message',
            text: 'This account is blocked. Contact customer support.'
          });
        }
        setProblem({ kind: 'message', text: genericError('sign you in', err) });
      }
    }
  });

  return (
    <form
      noValidate
      className='flex flex-col gap-4'
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <BackLink onClick={onBack}>Use mobile number</BackLink>
      <StepHeading title='Log in with email' />

      {notice && <FormAlert tone='success'>{notice}</FormAlert>}
      {problem?.kind === 'message' && <FormAlert>{problem.text}</FormAlert>}
      {problem?.kind === 'not-verified' && (
        <FormAlert>
          Please verify your email first. We sent a link to {problem.email}.{' '}
          {resent ? (
            <strong>Link sent again.</strong>
          ) : (
            <button
              type='button'
              className='font-semibold underline underline-offset-4'
              onClick={async () => {
                try {
                  await resend.mutateAsync(problem.email);
                  setResent(true);
                } catch {
                  setProblem({ kind: 'message', text: genericError('send the link', null) });
                }
              }}
            >
              Resend link
            </button>
          )}
        </FormAlert>
      )}

      <form.AppField
        name='email'
        children={(f) => (
          <f.TextField
            label='Email'
            type='email'
            autoComplete='email'
            placeholder='you@example.com'
            autoFocus
          />
        )}
      />
      <form.AppField
        name='password'
        children={() => (
          <PasswordField
            label='Password'
            autoComplete='current-password'
            placeholder='Your password'
          />
        )}
      />
      <form.Subscribe selector={(s) => s.values.email}>
        {(email) => (
          <Button
            type='button'
            variant='link'
            className='h-auto self-end px-0'
            onClick={() => onForgot(email)}
          >
            Forgot password?
          </Button>
        )}
      </form.Subscribe>

      <form.AppForm>
        <form.SubmitButton size='lg' className='w-full'>
          <form.Subscribe selector={(s) => s.isSubmitting}>
            {(submitting) => (submitting ? 'Signing in…' : 'Log in')}
          </form.Subscribe>
        </form.SubmitButton>
      </form.AppForm>

      <p className='text-muted-foreground text-center text-sm'>
        New here?{' '}
        <Button type='button' variant='link' className='h-auto px-0' onClick={onRegister}>
          Create an account
        </Button>
      </p>
    </form>
  );
}
