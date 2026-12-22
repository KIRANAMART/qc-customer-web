import type { GeoPoint, Place } from '@/lib/location/types';

/** One search result. Safe to import in the browser. */
export interface FoundPlace {
  id: string;
  /** "Indiranagar" */
  title: string;
  /** "Bengaluru, Karnataka" */
  subtitle: string;
  point: GeoPoint;
  place: Place;
  /** An area opens the map wider than a building. */
  kind: 'area' | 'building';
}

export interface PlaceSearchResult {
  places: FoundPlace[];
  /** Line the provider's terms ask for ("Powered by Google"). */
  attribution: string | null;
}

/**
 * One provider of place names. Google comes with KAN-270 as one new file plus one line in index.ts;
 * keys then stay on the server. Methods throw ApiError PLACES_UNAVAILABLE when the provider fails.
 */
export interface PlacesProvider {
  /** Up to 5 places in India. */
  search(query: string): Promise<PlaceSearchResult>;
  /** Address text of a point; null when there is none. */
  reverse(point: GeoPoint): Promise<Place | null>;
}
