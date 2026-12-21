import { useMutation } from '@tanstack/react-query';
import type { RegisterInput } from '../schemas/register';
import { authFetch } from './auth-fetch';

export function useRegister() {
  return useMutation({
    mutationFn: (v: RegisterInput) => authFetch<{ email: string }>('register', { body: v })
  });
}
