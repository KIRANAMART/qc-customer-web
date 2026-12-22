'use client';

import { Button, useAppForm } from '@kiranamart/ui-web';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { isAuthApiError } from '../api/auth-api-error';
import { useUpdateProfile } from '../api/use-update-profile';
import { profileSchema, type ProfileFormValues } from '../schemas/profile';
import { genericError } from './error-text';
import { FormAlert } from '@/components/form-alert';
import { StepHeading } from './step-heading';

const EMAIL_TAKEN = 'This email is already used by another account. Use another or leave it empty.';

/**
 * W5.4 Complete profile, once after the first OTP or Google login. Name required, email optional
 * (gets a confirm link in the background). "Skip for now" asks again at checkout.
 */
export function CompleteProfileForm({
  next,
  initial
}: {
  next: string;
  initial: { name: string | null; email: string | null };
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const update = useUpdateProfile();

  const form = useAppForm({
    defaultValues: { name: initial.name ?? '', email: initial.email ?? '' } as ProfileFormValues,
    validators: { onSubmit: profileSchema },
    onSubmit: async ({ value, formApi }) => {
      setError(null);
      try {
        await update.mutateAsync(value);
        router.push(next);
        router.refresh();
      } catch (err) {
        if (isAuthApiError(err) && err.code === 'EMAIL_TAKEN') {
          formApi.setFieldMeta('email', (m) => ({
            ...m,
            isTouched: true,
            errorMap: { ...m.errorMap, onSubmit: [{ message: EMAIL_TAKEN }] }
          }));
          return;
        }
        setError(genericError('save your details', err));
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
      <StepHeading title='Tell us about you'>
        Just once. This helps the rider and support reach you.
      </StepHeading>
      {error && <FormAlert>{error}</FormAlert>}
      <form.AppField
        name='name'
        children={(f) => (
          <f.TextField label='Full name' autoComplete='name' placeholder='Your name' autoFocus />
        )}
      />
      <form.AppField
        name='email'
        listeners={{
          // Typing again clears the "already used" message.
          onChange: ({ fieldApi }) => {
            const submitErrors = fieldApi.state.meta.errorMap.onSubmit;
            if (submitErrors) {
              fieldApi.setMeta((m) => ({ ...m, errorMap: { ...m.errorMap, onSubmit: undefined } }));
            }
          }
        }}
        children={(f) => (
          <f.TextField
            label='Email (optional)'
            type='email'
            autoComplete='email'
            placeholder='you@example.com'
            description='For order receipts and offers.'
          />
        )}
      />
      <form.AppForm>
        <form.SubmitButton size='lg' className='w-full'>
          <form.Subscribe selector={(s) => s.isSubmitting}>
            {(submitting) => (submitting ? 'Saving…' : 'Continue')}
          </form.Subscribe>
        </form.SubmitButton>
      </form.AppForm>
      <Button
        type='button'
        variant='ghost'
        onClick={() => {
          router.push(next);
          router.refresh();
        }}
      >
        Skip for now
      </Button>
    </form>
  );
}
