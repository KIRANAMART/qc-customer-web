import type { components } from '@kiranamart/api-customer';
import { backendClient, callBackend, type BackendOptions } from '@/lib/api/call-backend';
import type { Delivery } from '../types';
import type { DeliveryChecker } from './types';

type DeliveryResource = components['schemas']['ServiceabilityResource'];

export function toDelivery(d: DeliveryResource): Delivery {
  return {
    serviceable: d.serviceable,
    reason: d.reason,
    store: d.store && { id: d.store.id, name: d.store.name },
    city: d.city && { name: d.city.name, expectedLaunchMonth: d.city.expected_launch_month },
    etaMinutes: d.eta_minutes,
    // The backend writes +05:30; one spelling keeps the cookie and the comparisons simple.
    nextOpeningAt: d.next_opening_at && new Date(d.next_opening_at).toISOString(),
    closureName: d.closure_name
  };
}

export function createLaravelDeliveryChecker(options: BackendOptions = {}): DeliveryChecker {
  return {
    async check({ latitude, longitude }) {
      const { data } = await callBackend(() =>
        backendClient(options).POST('/stores/serviceability/check', {
          body: { latitude, longitude }
        })
      );
      return toDelivery(data);
    }
  };
}
