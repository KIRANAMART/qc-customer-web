'use client';

import { useState } from 'react';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import type { Delivery, GeoPoint, Place } from '@/lib/location/types';
import { useCheckDelivery } from '../api/use-check-delivery';
import { useReversePlace } from '../api/use-reverse-place';

/** Where the map opens. */
export interface PinStart {
  point: GeoPoint;
  /** Known from the search or a saved address, else the map provider is asked. */
  place: Place | null;
  kind: 'area' | 'building';
  /** Only after detecting. */
  accuracyMetres: number | null;
}

export interface PinnedPlace {
  point: GeoPoint;
  /** Null: the map has no address here. */
  place: Place | null;
  delivery: Delivery;
}

const SETTLE_MS = 500;

/** The point under the pin with its address and delivery check, 500 ms after the map stops. */
export function usePinnedPlace(start: PinStart) {
  const [point, setPoint] = useState(start.point);
  const settled = useDebouncedValue(point, SETTLE_MS);
  const moved = point !== start.point;
  const known = settled === start.point ? start.place : null;

  const reverse = useReversePlace(settled, known === null);
  const check = useCheckDelivery(settled);

  const pending =
    settled !== point ||
    check.isPending ||
    (check.isError && check.isFetching) ||
    (known === null && reverse.isPending);
  const pinned: PinnedPlace | null =
    pending || !check.data
      ? null
      : { point, place: known ?? reverse.data?.place ?? null, delivery: check.data.delivery };

  return {
    point,
    move: setPoint,
    moved,
    pending,
    pinned,
    checkFailed: !pending && check.isError,
    retry: () => void check.refetch()
  };
}
