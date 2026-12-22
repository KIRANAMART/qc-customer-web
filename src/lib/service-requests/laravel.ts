import { backendClient, bearer, callBackend, type BackendOptions } from '@/lib/api/call-backend';
import type { ServiceRequestAdapter } from './types';

export function createLaravelServiceRequests(options: BackendOptions = {}): ServiceRequestAdapter {
  return {
    async create(input, accessToken) {
      const { data } = await callBackend(() =>
        backendClient(options).POST('/stores/service-requests', {
          ...(accessToken ? bearer(accessToken) : {}),
          body: {
            phone: input.phone,
            latitude: input.point.latitude,
            longitude: input.point.longitude,
            area: input.area,
            city: input.city,
            pincode: input.pincode,
            consent_text: input.consentText
          }
        })
      );
      return { alreadyRequested: data.already_requested };
    }
  };
}
