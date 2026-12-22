'use client';

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { FakeMovingMap } from './fake-moving-map';
import type { MapProviderName } from './provider-name';
import type { MapAdapter } from './types';

const ADAPTERS: Record<MapProviderName, MapAdapter | null> = {
  none: null,
  fake: { MovingMap: FakeMovingMap }
  // KAN-270: google: { MovingMap: GoogleMovingMap }
};

interface MapState {
  /** The map to draw, or null: none in this environment, or it did not load. */
  adapter: MapAdapter | null;
  fail: () => void;
  /** Null when there is nothing to try again. */
  retry: (() => void) | null;
}

const MapContext = createContext<MapState>({ adapter: null, fail: () => {}, retry: null });

/** Layouts pass `provider={mapProviderName()}`; tests can pass their own `adapter`. */
export function MapProvider({
  provider = 'none',
  adapter = ADAPTERS[provider],
  children
}: {
  provider?: MapProviderName;
  adapter?: MapAdapter | null;
  children: ReactNode;
}) {
  const [failed, setFailed] = useState(false);
  const state = useMemo<MapState>(
    () => ({
      adapter: failed ? null : adapter,
      fail: () => setFailed(true),
      retry: failed ? () => setFailed(false) : null
    }),
    [adapter, failed]
  );
  return <MapContext value={state}>{children}</MapContext>;
}

export const useMap = () => useContext(MapContext);
