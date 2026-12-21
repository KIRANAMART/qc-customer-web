import { useMutation } from '@tanstack/react-query';
import { authFetch } from './auth-fetch';

export function useVerifyEmail() {
  return useMutation({
    mutationFn: (token: string) => authFetch('email/verify', { body: { token } })
  });
}
