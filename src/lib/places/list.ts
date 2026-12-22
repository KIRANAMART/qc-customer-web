import { metresBetween } from '@/lib/location/distance';
import { AREAS } from './areas';
import type { PlacesProvider } from './types';
import { placesUnavailable } from './unavailable';

const MAX_RESULTS = 5;
/** Farther from every known area than this, and the list has no name for the point. */
const NEAREST_WITHIN_M = 3_000;

const plain = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, '');
const idOf = (a: (typeof AREAS)[number]) => `${a.pincode}-${plain(a.area)}`;

/** Development only: searches a short fixed list and names a point after the nearest area. */
export const listPlacesProvider: PlacesProvider = {
  async search(query) {
    const wanted = plain(query);
    const found = AREAS.filter((a) => plain(`${a.area}${a.city}${a.pincode}`).includes(wanted));
    return {
      places: found.slice(0, MAX_RESULTS).map((a) => ({
        id: idOf(a),
        title: a.area,
        subtitle: `${a.city}, ${a.state}`
      })),
      attribution: 'Test list: a few areas in Bengaluru, Pune, Mysuru and Lucknow'
    };
  },

  async details(id) {
    const a = AREAS.find((known) => idOf(known) === id);
    if (!a) throw placesUnavailable();
    return {
      point: { latitude: a.latitude, longitude: a.longitude },
      place: { area: a.area, city: a.city, pincode: a.pincode },
      kind: a.kind ?? 'area'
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
