import { useMutation } from '@tanstack/react-query';
import type { EmailLoginInput } from '../schemas/email-login';
import { authFetch } from './auth-fetch';
import type { SessionResponse } from './types';

export function useEmailLogin() {
  return useMutation({
    mutationFn: (v: EmailLoginInput) => authFetch<SessionResponse>('login', { body: v })
  });
}
