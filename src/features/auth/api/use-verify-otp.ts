import { useMutation } from '@tanstack/react-query';
import { authFetch } from './auth-fetch';
import type { SessionResponse } from './types';

export interface VerifyOtpVariables {
  phone: string;
  code: string;
  /** From a Google sign-in that needs a mobile (202 phone_required). */
  googleLinkToken?: string | null;
}

export function useVerifyOtp() {
  return useMutation({
    mutationFn: (v: VerifyOtpVariables) => authFetch<SessionResponse>('otp/verify', { body: v })
  });
}
