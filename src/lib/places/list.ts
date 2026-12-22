import { metresBetween } from '@/lib/location/distance';
import { AREAS } from './areas';
import type { PlacesProvider } from './types';

const MAX_RESULTS = 5;
/** Farther from every known area than this, and the list has no name for the point. */
const NEAREST_WITHIN_M = 3_000;

const plain = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, '');

/** Development only: searches a short fixed list and names a point after the nearest area. */
export const listPlacesProvider: PlacesProvider = {
  async search(query) {
    const wanted = plain(query);
    const found = AREAS.filter((a) => plain(`${a.area}${a.city}${a.pincode}`).includes(wanted));
    return {
      places: found.slice(0, MAX_RESULTS).map((a) => ({
        id: `${a.pincode}-${plain(a.area)}`,
        title: a.area,
        subtitle: `${a.city}, ${a.state}`,
        point: { latitude: a.latitude, longitude: a.longitude },
        place: { area: a.area, city: a.city, pincode: a.pincode },
        kind: a.kind ?? 'area'
      })),
      attribution: 'Test list: a few areas in Bengaluru, Pune, Mysuru and Lucknow'
    };
  },

  async reverse(point) {
    const [nearest] = AREAS.map((a) => ({ a, metres: metresBetween(a, point) })).toSorted(
      (x, y) => x.metres - y.metres
    );
    if (!nearest || nearest.metres > NEAREST_WITHIN_M) return null;
    const { area, city, pincode } = nearest.a;
    return { area, city, pincode };
  }
};
