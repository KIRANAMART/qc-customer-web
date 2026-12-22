'use client';

import { useCallback, useRef, useState } from 'react';
import type { GeoPoint } from '@/lib/location/types';

export type PositionStatus = 'idle' | 'asking' | 'denied' | 'unavailable' | 'unsupported';

export interface DetectedPosition {
  point: GeoPoint;
  accuracyMetres: number;
}

const TIMEOUT_MS = 10_000;

/** Asks the browser for the position, only when `locate` is called (a tap on the button). */
export function useCurrentPosition(onFound: (position: DetectedPosition) => void) {
  const [status, setStatus] = useState<PositionStatus>('idle');
  const latest = useRef(0);

  const locate = useCallback(() => {
    if (!('geolocation' in navigator)) return setStatus('unsupported');
    const request = ++latest.current;
    const current = () => request === latest.current;
    setStatus('asking');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (!current()) return;
        setStatus('idle');
        onFound({
          point: { latitude: coords.latitude, longitude: coords.longitude },
          accuracyMetres: coords.accuracy
        });
      },
      (error) => {
        if (current()) setStatus(error.code === error.PERMISSION_DENIED ? 'denied' : 'unavailable');
      },
      { enableHighAccuracy: true, timeout: TIMEOUT_MS, maximumAge: 60_000 }
    );
  }, [onFound]);

  /** Searching instead: a late answer of the browser no longer moves the customer to the map. */
  const cancel = useCallback(() => {
    latest.current++;
    setStatus((s) => (s === 'asking' ? 'idle' : s));
  }, []);

  return { status, locate, cancel };
}
