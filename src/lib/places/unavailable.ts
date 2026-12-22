import { ApiError } from '@/lib/api/errors';

/** Our own words for the screen. The reason belongs in the server log. */
export const placesUnavailable = () =>
  new ApiError('PLACES_UNAVAILABLE', { message: 'Place search is not available.' });
