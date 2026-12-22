// https://developers.google.com/maps/documentation/places/web-service/place-details
import { z } from 'zod';
import type { PlaceDetails } from '../types';
import { fillGaps, placeFrom } from './address-parts';
import { callGoogle, googleFailed, type GoogleAccess } from './call-google';
import { reverseGeocode } from './reverse-geocode';

const ENDPOINT = 'https://places.googleapis.com/v1/places/';
/** Only fields of the cheapest price group (Essentials). The name of the place costs more. */
const FIELDS = 'location,addressComponents,types';
/** The pin belongs on a door: open the map close by. */
const BUILDING = ['premise', 'subpremise', 'street_address', 'establishment', 'point_of_interest'];

const answerSchema = z.object({
  location: z.object({ latitude: z.number(), longitude: z.number() }),
  addressComponents: z
    .array(z.object({ longText: z.string().default(''), types: z.array(z.string()).default([]) }))
    .default([]),
  types: z.array(z.string()).default([])
});

export async function placeDetails(
  google: GoogleAccess,
  id: string,
  session: string
): Promise<PlaceDetails> {
  const what = 'place details';
  const url = new URL(ENDPOINT + encodeURIComponent(id));
  url.search = new URLSearchParams({
    sessionToken: session,
    languageCode: 'en',
    regionCode: 'in'
  }).toString();
  const { location, addressComponents, types } = await callGoogle(google, what, answerSchema, url, {
    headers: { 'X-Goog-Api-Key': google.serverKey, 'X-Goog-FieldMask': FIELDS }
  });

  const point = {
    latitude: Number(location.latitude.toFixed(6)),
    longitude: Number(location.longitude.toFixed(6))
  };
  let place = placeFrom(addressComponents.map((c) => ({ text: c.longText, types: c.types })));
  // A whole area often has no pincode of its own, but the point in its middle has one.
  if (!place?.pincode)
    place = fillGaps(place, await reverseGeocode(google, point).catch(() => null));
  if (!place) throw googleFailed(what, 'a place without an address');
  return {
    point,
    place,
    kind: types.some((type) => BUILDING.includes(type)) ? 'building' : 'area'
  };
}
