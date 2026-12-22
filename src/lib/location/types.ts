// Delivery location of the customer (KAN-266). Safe to import in the browser and on the server.

export interface GeoPoint {
  latitude: number;
  longitude: number;
}

/** What the map says about a point. Pincode and city can be missing outside towns. */
export interface Place {
  /** "100 Feet Road, Indiranagar" */
  area: string;
  city: string | null;
  pincode: string | null;
}

export type DeliveryReason = 'outside' | 'coming_soon' | 'closed';

/** Answer of the backend's serviceability check (KAN-261). */
export interface Delivery {
  serviceable: boolean;
  /** Null when serviceable. `closed`: a store delivers there, but not now. */
  reason: DeliveryReason | null;
  store: { id: string; name: string } | null;
  /** The nearest city we know, within 50 km. */
  city: { name: string; expectedLaunchMonth: string | null } | null;
  etaMinutes: number | null;
  /** ISO time, only for `closed`. Null when nobody knows yet. */
  nextOpeningAt: string | null;
  closureName: string | null;
}

export interface ChosenLocation {
  point: GeoPoint;
  place: Place;
  /** Set when a saved address was chosen. Its name is only shown to its owner. */
  address: { id: string; name: string; customerId: string } | null;
  delivery: Delivery;
  /** ISO time of the last delivery check. */
  checkedAt: string;
}

/** A store covers the place, open or not: the shop works, checkout waits for the opening. */
export function hasStore(delivery: Delivery): boolean {
  return delivery.serviceable || delivery.reason === 'closed';
}
