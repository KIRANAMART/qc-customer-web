import { useMutation } from '@tanstack/react-query';
import { authFetch } from './auth-fetch';
import type { OtpSent } from './types';

/** Send (or resend) the SMS code. `phone` as typed ("98765 43210"); the server normalises it. */
export function useRequestOtp() {
  return useMutation({
    mutationFn: (phone: string) => authFetch<OtpSent>('otp/request', { body: { phone } })
  });
}
