'use client';

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { FakeMovingMap } from './fake-moving-map';
import { GoogleMovingMap } from './google-moving-map';
import type { MapConfig } from './map-config';
import type { MapAdapter, MovingMapProps } from './types';

const NO_MAP: MapConfig = { provider: 'none' };

function adapterFor(config: MapConfig): MapAdapter | null {
  switch (config.provider) {
    case 'google': {
      const { browserKey } = config;
      return {
        MovingMap: (props: MovingMapProps) => <GoogleMovingMap {...props} browserKey={browserKey} />
      };
    }
    case 'fake':
      return { MovingMap: FakeMovingMap };
    case 'none':
      return null;
  }
}

interface MapState {
  /** The map to draw, or null: none in this environment, or it did not load. */
  adapter: MapAdapter | null;
  fail: () => void;
  /** Null when there is nothing to try again. */
  retry: (() => void) | null;
}

const MapContext = createContext<MapState>({ adapter: null, fail: () => {}, retry: null });

/** Layouts pass `config={mapConfig()}`; tests can pass their own `adapter`. */
export function MapProvider({
  config = NO_MAP,
  adapter: ownAdapter,
  children
}: {
  config?: MapConfig;
  adapter?: MapAdapter | null;
  children: ReactNode;
}) {
  // Kept between renders: a new adapter would throw the map away and load (and pay) it again.
  const [configured] = useState(() => adapterFor(config));
  const adapter = ownAdapter === undefined ? configured : ownAdapter;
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
