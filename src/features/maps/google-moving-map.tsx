'use client';

import { useEffect, useEffectEvent, useRef, useState } from 'react';
import type { GeoPoint } from '@/lib/location/types';
import { AccuracyCircle } from './accuracy-circle';
import { loadGoogleMaps, onGoogleMapsRefused } from './google-loader';
import type { GoogleMap, LatLngLiteral } from './google-maps-types';
import type { MovingMapProps } from './types';

/** google.maps.ControlPosition.RIGHT_TOP: our own button sits at the bottom right. */
const RIGHT_TOP = 7;
const MIN_ZOOM = 5;

// 6 decimals is 10 cm, as the backend saves it.
const toPoint = ({ lat, lng }: LatLngLiteral): GeoPoint => ({
  latitude: Number(lat.toFixed(6)),
  longitude: Number(lng.toFixed(6))
});
const isSame = (a: GeoPoint, b: GeoPoint) =>
  a.latitude === b.latitude && a.longitude === b.longitude;

/** Google Maps moving under our fixed pin (MAP_PROVIDER=google, KAN-270). */
export function GoogleMovingMap({
  browserKey,
  centre,
  zoom: startZoom,
  onMove,
  accuracyMetres,
  onFail
}: MovingMapProps & { browserKey: string }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<GoogleMap | null>(null);
  const [zoom, setZoom] = useState(startZoom);
  /** Where the map is as far as we know: tells the customer's moves from our own. */
  const shown = useRef(toPoint({ lat: centre.latitude, lng: centre.longitude }));
  /** Points this map reported. They come back as `centre`, late while the map is still moving. */
  const reported = useRef(new WeakSet<GeoPoint>());

  const start = useEffectEvent(() => ({
    center: { lat: centre.latitude, lng: centre.longitude },
    zoom: startZoom
  }));
  const moved = useEffectEvent((point: GeoPoint) => {
    if (isSame(point, shown.current)) return;
    shown.current = point;
    reported.current.add(point);
    onMove(point);
  });
  const fail = useEffectEvent(() => onFail());

  useEffect(() => {
    let active = true;
    const stopListening = onGoogleMapsRefused(() => fail());
    loadGoogleMaps(browserKey).then(
      (library) => {
        if (!active || !boxRef.current) return;
        const created = new library.Map(boxRef.current, {
          ...start(),
          minZoom: MIN_ZOOM,
          // One finger moves the map: it lies in a sheet of its own, not in a long page.
          gestureHandling: 'greedy',
          clickableIcons: false,
          cameraControl: false,
          fullscreenControl: false,
          mapTypeControl: false,
          streetViewControl: false,
          zoomControl: true,
          zoomControlOptions: { position: RIGHT_TOP }
        });
        created.addListener('center_changed', () => {
          const now = created.getCenter();
          if (active && now) moved(toPoint(now.toJSON()));
        });
        created.addListener('zoom_changed', () => {
          if (active) setZoom((old) => created.getZoom() ?? old);
        });
        setMap(created);
      },
      () => active && fail()
    );
    return () => {
      active = false;
      stopListening();
    };
  }, [browserKey]);

  // The point was set elsewhere ("Go to my current location").
  useEffect(() => {
    const point = toPoint({ lat: centre.latitude, lng: centre.longitude });
    if (!map || reported.current.has(centre) || isSame(point, shown.current)) return;
    shown.current = point;
    map.setCenter({ lat: centre.latitude, lng: centre.longitude });
  }, [map, centre]);

  return (
    <div
      role='group'
      aria-label='Map. The pin stays in the middle, arrow keys move the map, plus and minus zoom'
      className='bg-muted absolute inset-0 overflow-hidden'
    >
      <div ref={boxRef} className='size-full' />
      {map ? (
        <AccuracyCircle latitude={centre.latitude} zoom={zoom} metres={accuracyMetres} />
      ) : (
        <span
          role='status'
          className='text-muted-foreground absolute inset-0 grid place-items-center text-sm'
        >
          Loading map…
        </span>
      )}
    </div>
  );
}
