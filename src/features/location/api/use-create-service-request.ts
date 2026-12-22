import { useMutation } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api/client-fetch';

/** "Notify me" for the chosen location. */
export function useCreateServiceRequest() {
  return useMutation({
    mutationFn: (phone: string) =>
      apiFetch<{ alreadyRequested: boolean }>('service-requests', {
        method: 'POST',
        body: { phone }
      })
  });
}
