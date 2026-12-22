import type { GeoPoint } from '@/lib/location/types';

/** "Notify me" for a place without a store (KAN-266, backend KAN-262). */
export interface ServiceRequestInput {
  /** +91XXXXXXXXXX */
  phone: string;
  point: GeoPoint;
  area: string;
  city: string | null;
  pincode: string;
  /** The exact words next to the button. */
  consentText: string;
}

export interface ServiceRequestAdapter {
  /**
   * `alreadyRequested` is only ever true for a signed-in customer's own verified number, so nobody
   * can test whether a number is on the list.
   */
  create(
    input: ServiceRequestInput,
    accessToken: string | null
  ): Promise<{ alreadyRequested: boolean }>;
}
