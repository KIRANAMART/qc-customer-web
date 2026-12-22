'use client';

import { useAppForm } from '@kiranamart/ui-web';
import { useState } from 'react';
import { isAuthApiError } from '../api/auth-api-error';
import { useForgotPassword } from '../api/use-forgot-password';
import { formatSeconds } from '../hooks/use-countdown';
import { emailOnlySchema, type EmailOnlyInput } from '../schemas/email';
import { BackLink } from './back-link';
import { genericError } from './error-text';
import { FormAlert } from '@/components/form-alert';
import { StepHeading } from './step-heading';

/** W5.3 Forgot password: always "if an account exists, we sent a link" (no account hints). */
export function ForgotPasswordStep({
  initialEmail = '',
  onBack,
  onSent
}: {
  initialEmail?: string;
  onBack: () => void;
  onSent: (email: string) => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const forgot = useForgotPassword();

  const form = useAppForm({
    defaultValues: { email: initialEmail } as EmailOnlyInput,
    validators: { onSubmit: emailOnlySchema },
    onSubmit: async ({ value }) => {
      setError(null);
      const { email } = emailOnlySchema.parse(value);
      try {
        await forgot.mutateAsync(email);
        onSent(email);
      } catch (err) {
        if (isAuthApiError(err) && err.code === 'RATE_LIMITED') {
          return setError(
            `Too many reset emails. Try again in ${formatSeconds(err.retryAfter ?? 3600)}.`
          );
        }
        setError(genericError('send the reset link', err));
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
      <BackLink onClick={onBack}>Log in with email</BackLink>
      <StepHeading title='Reset password'>
        Enter your account email. If it exists, we will send a reset link.
      </StepHeading>
      {error && <FormAlert>{error}</FormAlert>}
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
      <form.AppForm>
        <form.SubmitButton size='lg' className='w-full'>
          Send reset link
        </form.SubmitButton>
      </form.AppForm>
      <p className='text-muted-foreground text-center text-xs'>Max 3 reset emails per hour.</p>
    </form>
  );
}
