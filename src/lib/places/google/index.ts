import type { PlacesProvider } from '../types';
import { autocomplete } from './autocomplete';
import { placeDetails } from './place-details';
import { reverseGeocode } from './reverse-geocode';

/** Google Places API (New) and Geocoding API (KAN-270), called with the secret server key. */
export function googlePlacesProvider(
  serverKey: string,
  fetchFn: typeof fetch = fetch
): PlacesProvider {
  const google = { serverKey, fetchFn };
  return {
    search: (query, options) => autocomplete(google, query, options),
    details: (id, session) => placeDetails(google, id, session),
    reverse: (point) => reverseGeocode(google, point)
  };
}
