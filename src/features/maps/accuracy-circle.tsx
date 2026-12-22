import { metresPerPixel } from './projection';

/** Around the pin: how exact a detected position is. */
export function AccuracyCircle({
  latitude,
  zoom,
  metres
}: {
  latitude: number;
  zoom: number;
  metres: number | null;
}) {
  if (!metres) return null;
  const diameter = (2 * metres) / metresPerPixel(latitude, zoom);
  return (
    <span
      className='border-primary bg-primary/15 pointer-events-none absolute top-1/2 left-1/2 -translate-1/2 rounded-full border'
      style={{ width: diameter, height: diameter }}
    />
  );
}
