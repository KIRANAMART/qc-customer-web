'use client';

import { useAppForm } from '@kiranamart/ui-web';
import { useState } from 'react';
import { isAuthApiError } from '../api/auth-api-error';
import { useRegister } from '../api/use-register';
import { PASSWORD_HINT } from '../schemas/password';
import { registerSchema, type RegisterInput } from '../schemas/register';
import { BackLink } from './back-link';
import { genericError } from './error-text';
import { FormAlert } from '@/components/form-alert';
import { PasswordField } from './password-field';
import { StepHeading } from './step-heading';
import { TermsNote } from './terms-note';

/** W5.3 Create account with email. The account works after the email link is opened (24 h). */
export function RegisterStep({
  onBack,
  onRegistered
}: {
  onBack: () => void;
  onRegistered: (email: string) => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const register = useRegister();

  const form = useAppForm({
    defaultValues: { name: '', email: '', password: '' } as RegisterInput,
    validators: { onSubmit: registerSchema },
    onSubmit: async ({ value }) => {
      setError(null);
      const input = registerSchema.parse(value);
      try {
        await register.mutateAsync(input);
        onRegistered(input.email);
      } catch (err) {
        if (isAuthApiError(err) && err.code === 'EMAIL_TAKEN') {
          return setError('This email already has an account. Log in, or reset your password.');
        }
        if (isAuthApiError(err) && err.code === 'VALIDATION_FAILED') {
          return setError(Object.values(err.fields)[0] ?? err.message);
        }
        setError(genericError('create the account', err));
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
      <StepHeading title='Create account' />
      {error && <FormAlert>{error}</FormAlert>}

      <form.AppField
        name='name'
        children={(f) => (
          <f.TextField label='Full name' autoComplete='name' placeholder='Your name' autoFocus />
        )}
      />
      <form.AppField
        name='email'
        children={(f) => (
          <f.TextField
            label='Email'
            type='email'
            autoComplete='email'
            placeholder='you@example.com'
          />
        )}
      />
      <form.AppField
        name='password'
        children={() => (
          <PasswordField
            label='Password'
            autoComplete='new-password'
            placeholder='At least 8 characters'
            description={PASSWORD_HINT}
          />
        )}
      />
      <form.AppForm>
        <form.SubmitButton size='lg' className='w-full'>
          Create account
        </form.SubmitButton>
      </form.AppForm>
      <TermsNote />
    </form>
  );
}
