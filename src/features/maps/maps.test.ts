import { describe, expect, it } from 'vitest';
import { metresBetween } from '@/lib/location/distance';
import { metresPerPixel, movePoint } from './projection';
import { mapProviderName } from './provider-name';

const from = { latitude: 12.9719, longitude: 77.6412 };

describe('maps', () => {
  it('moves a point by pixels at the scale of the zoom', () => {
    const scale = metresPerPixel(from.latitude, 17);
    expect(scale).toBeCloseTo(1.16, 2);
    expect(metresBetween(from, movePoint(from, 30, 40, 17))).toBeCloseTo(50 * scale, 0);
    // Down on the screen is south, right is east.
    const moved = movePoint(from, 10, 10, 17);
    expect(moved.latitude).toBeLessThan(from.latitude);
    expect(moved.longitude).toBeGreaterThan(from.longitude);
  });

  it('never draws the test map in production', () => {
    expect(mapProviderName({ MAP_PROVIDER: 'fake', APP_ENV: 'dev' })).toBe('fake');
    expect(mapProviderName({ MAP_PROVIDER: 'fake', APP_ENV: 'production' })).toBe('none');
    expect(mapProviderName({})).toBe('none');
  });
});
