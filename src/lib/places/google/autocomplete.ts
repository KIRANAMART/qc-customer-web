// https://developers.google.com/maps/documentation/places/web-service/place-autocomplete
import { z } from 'zod';
import type { PlaceSearchOptions, PlaceSearchResult } from '../types';
import { callGoogle, type GoogleAccess } from './call-google';

const ENDPOINT = 'https://places.googleapis.com/v1/places:autocomplete';
const NEAR_RADIUS_M = 50_000;
/** Without this Google prefers places around our server. */
const INDIA = {
  rectangle: { low: { latitude: 6, longitude: 68 }, high: { latitude: 38, longitude: 98 } }
};
/** Nobody has groceries brought to a state or a district. */
const TOO_WIDE = ['country', 'administrative_area_level_1', 'administrative_area_level_2'];

const text = z.object({ text: z.string() });
const answerSchema = z.object({
  suggestions: z
    .array(
      z.object({
        placePrediction: z.object({
          placeId: z.string(),
          structuredFormat: z.object({ mainText: text, secondaryText: text.optional() }),
          types: z.array(z.string()).default([])
        })
      })
    )
    .default([])
});

export async function autocomplete(
  google: GoogleAccess,
  query: string,
  { near, session }: PlaceSearchOptions
): Promise<PlaceSearchResult> {
  const { suggestions } = await callGoogle(google, 'place search', answerSchema, ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': google.serverKey,
      'X-Goog-FieldMask': ['placeId', 'structuredFormat', 'types']
        .map((field) => `suggestions.placePrediction.${field}`)
        .join(',')
    },
    body: JSON.stringify({
      input: query,
      sessionToken: session,
      includedRegionCodes: ['in'],
      regionCode: 'in',
      languageCode: 'en',
      locationBias: near ? { circle: { center: near, radius: NEAR_RADIUS_M } } : INDIA
    })
  });
  return {
    places: suggestions
      .map((suggestion) => suggestion.placePrediction)
      .filter(({ types }) => !types.some((type) => TOO_WIDE.includes(type)))
      .map(({ placeId, structuredFormat: { mainText, secondaryText } }) => ({
        id: placeId,
        title: mainText.text,
        subtitle: secondaryText?.text ?? ''
      })),
    attribution: 'Google Maps'
  };
}
