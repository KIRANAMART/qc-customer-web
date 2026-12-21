import { useMutation } from '@tanstack/react-query';
import { authFetch } from './auth-fetch';

export function useResendVerification() {
  return useMutation({
    mutationFn: (email: string) => authFetch('email/resend', { body: { email } })
  });
}
