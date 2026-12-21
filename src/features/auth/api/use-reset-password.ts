import { useMutation } from '@tanstack/react-query';
import { authFetch } from './auth-fetch';

export function useResetPassword() {
  return useMutation({
    mutationFn: (v: { token: string; password: string }) => authFetch('password/reset', { body: v })
  });
}
