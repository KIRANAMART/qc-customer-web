import { useMutation } from '@tanstack/react-query';
import { authFetch } from './auth-fetch';

export function useForgotPassword() {
  return useMutation({
    mutationFn: (email: string) => authFetch('password/forgot', { body: { email } })
  });
}
