import { useMutation } from '@tanstack/react-query';
import { authFetch } from './auth-fetch';
import type { GooglePhoneRequired, SessionResponse } from './types';

/** Sends the Google ID token (from Google Identity Services, KAN-174) to the backend. */
export function useGoogleSignIn() {
  return useMutation({
    mutationFn: (idToken: string) =>
      authFetch<SessionResponse | GooglePhoneRequired>('google', { body: { idToken } })
  });
}
