import { googlePlacesProvider } from './google';
import { listPlacesProvider } from './list';
import type { PlacesProvider } from './types';
import { placesUnavailable } from './unavailable';

const unavailable = () => Promise.reject(placesUnavailable());

const noPlacesProvider: PlacesProvider = {
  search: unavailable,
  details: unavailable,
  reverse: unavailable
};

/**
 * Google when MAP_PROVIDER=google and the server key is there (KAN-270). Without the key the test
 * list goes on, but never in production: it names real points only roughly.
 */
export function getPlacesProvider(
  env: Record<string, string | undefined> = process.env
): PlacesProvider {
  const serverKey = env.GOOGLE_MAPS_SERVER_KEY?.trim();
  if (env.MAP_PROVIDER === 'google' && serverKey) return googlePlacesProvider(serverKey);
  return env.APP_ENV === 'production' ? noPlacesProvider : listPlacesProvider;
}
