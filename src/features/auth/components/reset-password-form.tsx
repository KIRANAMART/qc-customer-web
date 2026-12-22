'use client';

import { buttonVariants, useAppForm } from '@kiranamart/ui-web';
import Link from 'next/link';
import { useState } from 'react';
import { isAuthApiError } from '../api/auth-api-error';
import { useResetPassword } from '../api/use-reset-password';
import { PASSWORD_HINT } from '../schemas/password';
import { resetPasswordFormSchema, type ResetPasswordFormValues } from '../schemas/reset-password';
import { genericError } from './error-text';
import { FormAlert } from '@/components/form-alert';
import { PasswordField } from './password-field';
import { StepHeading } from './step-heading';

/** Reset password page (link from the email, 30 min, single use): new password + confirm. */
export function ResetPasswordForm({ token }: { token: string }) {
  const [state, setState] = useState<'form' | 'done' | 'invalid'>(token ? 'form' : 'invalid');
  const [error, setError] = useState<string | null>(null);
  const reset = useResetPassword();

  const form = useAppForm({
    defaultValues: { password: '', confirm: '' } as ResetPasswordFormValues,
    validators: { onSubmit: resetPasswordFormSchema },
    onSubmit: async ({ value }) => {
      setError(null);
      try {
        await reset.mutateAsync({ token, password: value.password });
        setState('done');
      } catch (err) {
        if (isAuthApiError(err) && err.code === 'LINK_INVALID') return setState('invalid');
        if (isAuthApiError(err) && err.code === 'VALIDATION_FAILED') {
          return setError(err.fields.password ?? err.message);
        }
        setError(genericError('change the password', err));
      }
    }
  });

  if (state === 'done') {
    return (
      <div className='flex flex-col gap-4'>
        <StepHeading title='Password changed'>
          You can now log in with your new password. For safety, every other device was signed out.
        </StepHeading>
        <Link
          href='/login?method=email'
          className={buttonVariants({ size: 'lg', className: 'w-full' })}
        >
          Log in with email
        </Link>
      </div>
    );
  }

  if (state === 'invalid') {
    return (
      <div className='flex flex-col gap-4'>
        <StepHeading title='Link expired'>
          This reset link is invalid or was already used. Reset links work for 30 minutes, once.
        </StepHeading>
        <Link
          href='/login?method=email'
          className={buttonVariants({ size: 'lg', className: 'w-full' })}
        >
          Ask for a new link
        </Link>
      </div>
    );
  }

  return (
    <form
      noValidate
      className='flex flex-col gap-4'
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <StepHeading title='Set a new password' />
      {error && <FormAlert>{error}</FormAlert>}
      <form.AppField
        name='password'
        children={() => (
          <PasswordField
            label='New password'
            autoComplete='new-password'
            description={PASSWORD_HINT}
          />
        )}
      />
      <form.AppField
        name='confirm'
        children={() => <PasswordField label='Confirm new password' autoComplete='new-password' />}
      />
      <form.AppForm>
        <form.SubmitButton size='lg' className='w-full'>
          Change password
        </form.SubmitButton>
      </form.AppForm>
    </form>
  );
}
