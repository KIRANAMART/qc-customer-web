import type { Delivery, GeoPoint } from '../types';

/** `mock` (AUTH_MODE=mock) or `laravel` (POST /customer/v1/stores/serviceability/check). */
export interface DeliveryChecker {
  check(point: GeoPoint): Promise<Delivery>;
}
