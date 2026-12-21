import { useMutation } from '@tanstack/react-query';
import { authFetch } from './auth-fetch';

/** Ends this device's session (no confirm dialog, W5.4). */
export function useLogout() {
  return useMutation({ mutationFn: () => authFetch('logout') });
}
