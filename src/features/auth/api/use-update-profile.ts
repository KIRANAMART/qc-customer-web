import { useMutation } from '@tanstack/react-query';
import type { ProfileFormValues } from '../schemas/profile';
import { authFetch } from './auth-fetch';
import type { CustomerUser } from './types';

export function useUpdateProfile() {
  return useMutation({
    mutationFn: (v: ProfileFormValues) =>
      authFetch<{ user: CustomerUser }>('me', { method: 'PATCH', body: v })
  });
}
