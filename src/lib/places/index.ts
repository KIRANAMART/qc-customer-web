import { ApiError } from '@/lib/api/errors';
import { listPlacesProvider } from './list';
import type { PlacesProvider } from './types';

const unavailable = () =>
  Promise.reject(new ApiError('PLACES_UNAVAILABLE', { message: 'Place search is not available.' }));

const noPlacesProvider: PlacesProvider = { search: unavailable, reverse: unavailable };

/** The test list names real points only roughly, so production has no search until KAN-270. */
export function getPlacesProvider(
  env: Record<string, string | undefined> = process.env
): PlacesProvider {
  return env.APP_ENV === 'production' ? noPlacesProvider : listPlacesProvider;
}
