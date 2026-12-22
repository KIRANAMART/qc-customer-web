'use client';

import { Button, toast } from '@kiranamart/ui-web';
import { useState } from 'react';
import { FormAlert } from '@/components/form-alert';
import { MobileField } from '@/components/mobile-field';
import { requestIdText } from '@/lib/api/error-text';
import { isApiError } from '@/lib/api/errors';
import {
  formatMobileDisplay,
  formatMobileInput,
  normaliseIndianMobile
} from '@/lib/phone/indian-mobile';
import { NOTIFY_CONSENT } from '@/lib/service-requests/consent';
import { useCreateServiceRequest } from '../api/use-create-service-request';
import { useRefreshLocation } from '../api/use-refresh-location';
import { useLocation } from './location-provider';

/** "Notify me": one mobile number, one SMS when we start here. No login, no OTP. */
export function NotifyForm({
  initialPhone,
  alreadyAsked
}: {
  /** +91XXXXXXXXXX of the signed-in customer. */
  initialPhone: string | null;
  /** Asked before on this device for this pincode. */
  alreadyAsked: boolean;
}) {
  const { locationChanged } = useLocation();
  const refresh = useRefreshLocation();
  const [value, setValue] = useState(formatMobileInput((initialPhone ?? '').replace(/^\+91/, '')));
  const [submitted, setSubmitted] = useState(false);
  const request = useCreateServiceRequest();
  const phone = normaliseIndianMobile(value);

  if (request.data?.alreadyRequested) {
    return (
      <FormAlert tone='success'>
        <strong>You are already on the list</strong> for this place. We will send one SMS when we
        start.
      </FormAlert>
    );
  }
  if (request.isSuccess || alreadyAsked) {
    return (
      <FormAlert tone='success'>
        <strong>Thanks, you are on the list.</strong> We will send one SMS
        {request.isSuccess && phone ? ` to ${formatMobileDisplay(phone)}` : ''} when we start here.
      </FormAlert>
    );
  }

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitted(true);
    if (!phone) {
      e.currentTarget.querySelector('input')?.focus();
      return;
    }
    request.mutate(phone, {
      onError: (error) => {
        if (!isApiError(error, 'PLACE_ALREADY_SERVED')) return;
        // A store opened since the last check: store the new answer and go to the shop.
        refresh.mutate(undefined, {
          onSuccess: ({ location }) => {
            if (!location) return;
            toast.success('Good news: we already deliver here.');
            locationChanged(location);
          }
        });
      }
    });
  }

  return (
    <form noValidate onSubmit={submit} className='flex flex-col gap-3'>
      {request.isError && !refresh.isPending && (
        <FormAlert>
          Couldn&apos;t save your number. Try again in a minute.{requestIdText(request.error)}
        </FormAlert>
      )}
      <MobileField
        id='notify-phone'
        label='Get a message when we start'
        value={value}
        onChange={setValue}
        readOnly={request.isPending}
        error={submitted && !phone ? 'Enter a 10-digit mobile number' : null}
      />
      <Button
        type='submit'
        className='h-11 w-full'
        loading={request.isPending || refresh.isPending}
      >
        {request.isPending ? 'Saving…' : 'Notify me'}
      </Button>
      <p className='text-muted-foreground text-xs'>{NOTIFY_CONSENT}</p>
    </form>
  );
}
