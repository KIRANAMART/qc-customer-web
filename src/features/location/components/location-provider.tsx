'use client';

import { toast } from '@kiranamart/ui-web';
import { usePathname, useRouter } from 'next/navigation';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
  type ReactNode
} from 'react';
import { useCustomer } from '@/features/auth/components/customer-provider';
import { rememberAsked } from '@/lib/location/asked-cookie';
import { needsRecheck } from '@/lib/location/freshness';
import { hasStore, type ChosenLocation } from '@/lib/location/types';
import { useRefreshLocation } from '../api/use-refresh-location';
import { useRestoreLocation } from '../api/use-restore-location';
import { LocationPicker } from './location-picker';

export const NOT_SERVICEABLE_PATH = '/not-serviceable';

interface LocationState {
  location: ChosenLocation | null;
  /** Any button may open the picker: header, not-serviceable page, notices. */
  openPicker: () => void;
  /** "Add" without a place we deliver to: the picker says why it opened (KAN-378). */
  openPickerToAdd: () => void;
  /** A new location was kept and the page is loading again for it. */
  changing: boolean;
  /** After a new location was kept: close the picker, show the right page with fresh data. */
  locationChanged: (location: ChosenLocation) => void;
}

const LocationContext = createContext<LocationState | null>(null);

export function useLocation(): LocationState {
  const state = useContext(LocationContext);
  if (!state) throw new Error('useLocation needs a LocationProvider (LocationShell in the layout)');
  return state;
}

/**
 * Delivery location for client components, plus the one picker of the page (STR-W4). The location
 * itself lives in an httpOnly cookie; the layout reads it on the server and passes it in.
 */
export function LocationProvider({
  location,
  outdated,
  autoOpen,
  children
}: {
  location: ChosenLocation | null;
  /** The cookie holds an old delivery check; ask the server to store the new one. */
  outdated: boolean;
  /** First visit to a shopping page: open the picker once by itself. */
  autoOpen: boolean;
  children: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [toAdd, setToAdd] = useState(false);
  const [changing, startChange] = useTransition();
  const customerId = useCustomer()?.id ?? null;
  const { mutateAsync: refresh } = useRefreshLocation();
  const { mutateAsync: restore } = useRestoreLocation();

  const openPicker = useCallback(() => {
    setToAdd(false);
    setOpen(true);
  }, []);
  const openPickerToAdd = useCallback(() => {
    setToAdd(true);
    setOpen(true);
  }, []);

  const locationChanged = useCallback(
    (next: ChosenLocation) => {
      setOpen(false);
      const served = hasStore(next.delivery);
      startChange(() => {
        if (!served) router.push(NOT_SERVICEABLE_PATH);
        else if (pathname === NOT_SERVICEABLE_PATH) router.push('/');
        router.refresh();
      });
      if (served) toast(`Now showing products for ${next.address?.name ?? next.place.area}.`);
    },
    [pathname, router]
  );

  useEffect(() => {
    // The page already shows the new answer, so a failure only means asking again next time.
    if (outdated) refresh().catch(() => {});
  }, [outdated, refresh]);

  // Coming back to a tab that was open for long: the store may have opened or closed.
  useEffect(() => {
    if (!location) return;
    const onVisible = () => {
      if (document.visibilityState !== 'visible' || !needsRecheck(location)) return;
      refresh()
        .then(() => router.refresh())
        .catch(() => {});
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [location, refresh, router]);

  // No location yet: a customer gets the last used address, everyone else is asked once.
  const triedFor = useRef<string | null>(null);
  const hasLocation = location !== null;
  useEffect(() => {
    const visitor = customerId ?? 'guest';
    if (hasLocation || triedFor.current === visitor) return;
    triedFor.current = visitor;
    const ask = () => {
      if (!autoOpen) return;
      rememberAsked();
      setOpen(true);
    };
    if (!customerId) return ask();
    restore()
      .then((result) => (result.location ? router.refresh() : ask()))
      .catch(ask);
  }, [autoOpen, customerId, hasLocation, restore, router]);

  const state = useMemo(
    () => ({ location, openPicker, openPickerToAdd, changing, locationChanged }),
    [location, openPicker, openPickerToAdd, changing, locationChanged]
  );
  return (
    <LocationContext value={state}>
      {children}
      <LocationPicker
        open={open}
        onOpenChange={setOpen}
        note={toAdd ? 'We need your location to add products to the cart.' : undefined}
      />
    </LocationContext>
  );
}
