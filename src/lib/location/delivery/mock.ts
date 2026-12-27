// Mock delivery check (KAN-266) for local work and Playwright. Same rules as the backend:
//   Indiranagar, Ulsoor (Bengaluru): open, 15 minutes      Koramangala: closed, opens at 06:00
//   Whitefield: only local shops deliver, 40 minutes (KAN-378)
//   other Bengaluru (e.g. Devanahalli): outside            Pune: coming soon, in two months
//   anywhere else (Mysuru, Lucknow): outside, no city
import { metresBetween } from '../distance';
import type { Delivery, GeoPoint } from '../types';
import type { DeliveryChecker } from './types';

const STORES = [
  { id: 'store_mock_1', name: 'Indiranagar', open: true, latitude: 12.9719, longitude: 77.6412 },
  { id: 'store_mock_2', name: 'Koramangala', open: false, latitude: 12.9352, longitude: 77.6245 }
];
const STORE_RADIUS_M = 3_500;
/** Vendors with their own delivery, no store of ours. */
const LOCAL_SHOPS = { latitude: 12.9698, longitude: 77.75 };

const CITIES = [
  { name: 'Bengaluru', live: true, latitude: 12.9716, longitude: 77.5946 },
  { name: 'Pune', live: false, latitude: 18.5204, longitude: 73.8567 }
];
const CITY_RADIUS_M = 50_000;

const NOTHING = {
  serviceable: false,
  store: null,
  city: null,
  etaMinutes: null,
  nextOpeningAt: null,
  closureName: null
} satisfies Omit<Delivery, 'reason'>;

/** The next 06:00 in India (00:30 UTC). */
function nextSixOClock(now: Date): string {
  const opening = new Date(now);
  opening.setUTCHours(0, 30, 0, 0);
  if (opening <= now) opening.setUTCDate(opening.getUTCDate() + 1);
  return opening.toISOString();
}

function inTwoMonths(now: Date): string {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 2, 1))
    .toISOString()
    .slice(0, 7);
}

export function mockDelivery(point: GeoPoint, now = new Date()): Delivery {
  const store = STORES.find((s) => metresBetween(s, point) <= STORE_RADIUS_M);
  if (store) {
    const covered = {
      ...NOTHING,
      store: { id: store.id, name: store.name },
      city: { name: 'Bengaluru', expectedLaunchMonth: null }
    };
    return store.open
      ? { ...covered, serviceable: true, reason: null, etaMinutes: 15 }
      : { ...covered, reason: 'closed', nextOpeningAt: nextSixOClock(now) };
  }
  if (metresBetween(LOCAL_SHOPS, point) <= STORE_RADIUS_M) {
    return {
      ...NOTHING,
      serviceable: true,
      reason: null,
      city: { name: 'Bengaluru', expectedLaunchMonth: null },
      etaMinutes: 40
    };
  }
  const city = CITIES.find((c) => metresBetween(c, point) <= CITY_RADIUS_M);
  if (!city) return { ...NOTHING, reason: 'outside' };
  return {
    ...NOTHING,
    reason: city.live ? 'outside' : 'coming_soon',
    city: { name: city.name, expectedLaunchMonth: city.live ? null : inTwoMonths(now) }
  };
}

export const mockDeliveryChecker: DeliveryChecker = {
  check: async (point) => mockDelivery(point)
};
