// The chosen location for pages and route handlers (KAN-266). Later pages (catalog, cart) read the
// store from here: (await getChosenLocation())?.delivery.store?.id
import { cookies } from 'next/headers';
import { cache } from 'react';
import { BROWSE_COOKIE, LOCATION_COOKIE, parseLocation } from './cookies';
import { getDeliveryChecker } from './delivery';
import { needsRecheck } from './freshness';
import type { ChosenLocation } from './types';

/** Asks the backend again for the same place. */
export async function recheckLocation(location: ChosenLocation): Promise<ChosenLocation> {
  const delivery = await getDeliveryChecker().check(location.point);
  return { ...location, delivery, checkedAt: new Date().toISOString() };
}

export interface LoadedLocation {
  location: ChosenLocation | null;
  /** The answer in the cookie is old. A page cannot write cookies, so the browser asks us to. */
  outdated: boolean;
}

/** Once per request, also when several components ask. */
export const loadLocation = cache(async (): Promise<LoadedLocation> => {
  const location = parseLocation((await cookies()).get(LOCATION_COOKIE)?.value);
  if (!location || !needsRecheck(location)) return { location, outdated: false };
  try {
    return { location: await recheckLocation(location), outdated: true };
  } catch {
    // Backend down: the last answer is better than an empty header.
    return { location, outdated: true };
  }
});

export async function getChosenLocation(): Promise<ChosenLocation | null> {
  return (await loadLocation()).location;
}

/** "Look around the shop anyway" was chosen for a place without a store. */
export async function isLookingAround(): Promise<boolean> {
  return (await cookies()).has(BROWSE_COOKIE);
}
