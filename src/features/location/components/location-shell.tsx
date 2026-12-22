import { cookies } from 'next/headers';
import type { ReactNode } from 'react';
import { CustomerProvider } from '@/features/auth/components/customer-provider';
import { MapProvider } from '@/features/maps/map-provider';
import { mapProviderName } from '@/features/maps/provider-name';
import { getCurrentCustomer } from '@/lib/auth/session';
import { ASKED_COOKIE } from '@/lib/location/asked-cookie';
import { loadLocation } from '@/lib/location/current-location';
import { LocationProvider } from './location-provider';

/** Wraps a layout: reads customer and location on the server for everything inside. */
export async function LocationShell({
  askOnFirstVisit = false,
  children
}: {
  /** Shopping pages only; login and account pages never open the picker by themselves. */
  askOnFirstVisit?: boolean;
  children: ReactNode;
}) {
  const [customer, { location, outdated }, jar] = await Promise.all([
    getCurrentCustomer(),
    loadLocation(),
    cookies()
  ]);
  // Another customer on this device, or a guest: the place stays, the name of the address does not.
  const visible =
    location?.address && location.address.customerId !== customer?.id
      ? { ...location, address: null }
      : location;

  return (
    <CustomerProvider customer={customer}>
      <MapProvider provider={mapProviderName()}>
        <LocationProvider
          location={visible}
          outdated={outdated}
          autoOpen={askOnFirstVisit && !jar.has(ASKED_COOKIE)}
        >
          {children}
        </LocationProvider>
      </MapProvider>
    </CustomerProvider>
  );
}
