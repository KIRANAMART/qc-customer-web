import type { ComponentType } from 'react';
import type { GeoPoint } from '@/lib/location/types';

export interface MovingMapProps {
  /** Point under the fixed pin in the middle. */
  centre: GeoPoint;
  /** 17 = a building, 15 = an area. Later changes by the customer stay inside the map. */
  zoom: number;
  /** Called while the map moves. */
  onMove: (centre: GeoPoint) => void;
  /** Radius of the green circle around the middle: how exact a detected position is. */
  accuracyMetres: number | null;
  /** The map could not load; the screen goes on without it. */
  onFail: () => void;
}

/**
 * One map provider: it draws a map that moves under our fixed pin. Google Maps (KAN-270) is one new
 * file plus one line in map-provider.tsx. Arrow keys must move it, + and - must zoom.
 */
export interface MapAdapter {
  MovingMap: ComponentType<MovingMapProps>;
}
