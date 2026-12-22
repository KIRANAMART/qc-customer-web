import type { GeoPoint, Place } from '@/lib/location/types';

/** One line of the search results. Where it is comes from `details`, once it is chosen. */
export interface PlaceSuggestion {
  id: string;
  /** "Indiranagar" */
  title: string;
  /** "Bengaluru, Karnataka" */
  subtitle: string;
}

export interface PlaceDetails {
  point: GeoPoint;
  place: Place;
  /** An area opens the map wider than a building. */
  kind: 'area' | 'building';
}

export interface PlaceSearchResult {
  places: PlaceSuggestion[];
  /** Line the provider's terms ask for ("Google Maps"). */
  attribution: string | null;
}

export interface PlaceSearchOptions {
  /** Places around this point come first. */
  near: GeoPoint | null;
  /** The same for all searches up to the chosen place: Google bills them as one session. */
  session: string;
}

/**
 * One provider of place names; its keys stay on the server. Methods throw ApiError
 * PLACES_UNAVAILABLE when the provider fails.
 */
export interface PlacesProvider {
  /** Up to 5 places in India. */
  search(query: string, options: PlaceSearchOptions): Promise<PlaceSearchResult>;
  /** Position and address of a search result; ends the search session. */
  details(id: string, session: string): Promise<PlaceDetails>;
  /** Address text of a point; null when there is none. */
  reverse(point: GeoPoint): Promise<Place | null>;
}
