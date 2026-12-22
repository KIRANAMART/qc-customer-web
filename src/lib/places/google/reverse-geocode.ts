// Address of a point: Geocoding API v3, like the admin web's address search (KAN-268).
// https://developers.google.com/maps/documentation/geocoding/requests-reverse-geocoding
import { z } from 'zod';
import type { GeoPoint, Place } from '@/lib/location/types';
import { fillGaps, placeFrom } from './address-parts';
import { callGoogle, googleFailed, type GoogleAccess } from './call-google';

const ENDPOINT = 'https://maps.googleapis.com/maps/api/geocode/json';

const answerSchema = z.object({
  status: z.string(),
  error_message: z.string().optional(),
  results: z
    .array(
      z.object({
        address_components: z.array(z.object({ long_name: z.string(), types: z.array(z.string()) }))
      })
    )
    .default([])
});

export async function reverseGeocode(google: GoogleAccess, point: GeoPoint): Promise<Place | null> {
  const what = 'reverse geocoding';
  const url = new URL(ENDPOINT);
  url.search = new URLSearchParams({
    latlng: `${point.latitude},${point.longitude}`,
    language: 'en',
    region: 'in',
    key: google.serverKey
  }).toString();
  const { status, error_message, results } = await callGoogle(google, what, answerSchema, url);
  if (status !== 'OK' && status !== 'ZERO_RESULTS') {
    throw googleFailed(what, `${status} ${error_message ?? ''}`);
  }
  // The most exact result comes first; wider ones may know the pincode or the city.
  return results
    .map((r) => placeFrom(r.address_components.map((c) => ({ text: c.long_name, types: c.types }))))
    .reduce(fillGaps, null);
}
