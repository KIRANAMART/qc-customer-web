import type { GeoPoint } from '@/lib/location/types';

const EQUATOR_METRES_PER_PIXEL = 156_543.034;
const METRES_PER_DEGREE = 111_320;

const cosine = (latitude: number) => Math.cos((latitude * Math.PI) / 180);

/** Same scale as Google Maps at this zoom. */
export function metresPerPixel(latitude: number, zoom: number): number {
  return (EQUATOR_METRES_PER_PIXEL * cosine(latitude)) / 2 ** zoom;
}

/** The point `x` pixels right and `y` pixels down. Flat, good enough for the few km a map shows. */
export function movePoint(from: GeoPoint, x: number, y: number, zoom: number): GeoPoint {
  const metres = metresPerPixel(from.latitude, zoom);
  return {
    latitude: Number((from.latitude - (y * metres) / METRES_PER_DEGREE).toFixed(6)),
    longitude: Number(
      (from.longitude + (x * metres) / (METRES_PER_DEGREE * cosine(from.latitude))).toFixed(6)
    )
  };
}

/** Pixels from a fixed origin, to draw something that stays in place while the map moves. */
export function toPixels(point: GeoPoint, zoom: number): { x: number; y: number } {
  const metres = metresPerPixel(point.latitude, zoom);
  return {
    x: (point.longitude * METRES_PER_DEGREE * cosine(point.latitude)) / metres,
    y: (-point.latitude * METRES_PER_DEGREE) / metres
  };
}
