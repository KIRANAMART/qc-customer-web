// The small part of the Google Maps JavaScript API that our map uses. Written down here instead of
// adding @types/google.maps, so only google-moving-map.tsx and the loader know Google.

export interface LatLngLiteral {
  lat: number;
  lng: number;
}

export interface GoogleMap {
  getCenter(): { toJSON(): LatLngLiteral } | undefined;
  setCenter(point: LatLngLiteral): void;
  getZoom(): number | undefined;
  addListener(event: 'center_changed' | 'zoom_changed', listener: () => void): unknown;
}

export interface GoogleMapOptions {
  center: LatLngLiteral;
  zoom: number;
  minZoom: number;
  gestureHandling: 'greedy';
  clickableIcons: boolean;
  cameraControl: boolean;
  fullscreenControl: boolean;
  mapTypeControl: boolean;
  streetViewControl: boolean;
  zoomControl: boolean;
  zoomControlOptions: { position: number };
}

export interface GoogleMapsLibrary {
  Map: new (element: HTMLElement, options: GoogleMapOptions) => GoogleMap;
}

export interface GoogleMapsNamespace {
  importLibrary(name: 'maps'): Promise<GoogleMapsLibrary>;
}
