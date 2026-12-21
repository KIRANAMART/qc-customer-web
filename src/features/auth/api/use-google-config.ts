import { useQuery } from '@tanstack/react-query';

export interface GoogleConfig {
  /** Google OAuth web client id; null when Google sign-in is off in this environment. */
  clientId: string | null;
}

/** Reads the Google sign-in settings once per page (KAN-174). */
export function useGoogleConfig() {
  return useQuery({
    queryKey: ['auth', 'google-config'],
    queryFn: async (): Promise<GoogleConfig> => {
      const res = await fetch('/api/auth/google/config');
      if (!res.ok) return { clientId: null };
      return (await res.json()) as GoogleConfig;
    },
    staleTime: Infinity,
    retry: 1
  });
}
