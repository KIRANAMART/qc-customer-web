import type { Place } from '@/lib/location/types';

export interface AddressPart {
  text: string;
  types: string[];
}

/** What people in Indian cities call the area, best first. */
const AREA_TYPES = ['sublocality_level_1', 'sublocality', 'neighborhood'];
const CITY_TYPES = ['locality', 'postal_town', 'administrative_area_level_3'];

// Same limits as the backend's address form.
const MAX_AREA = 150;
const MAX_CITY = 80;

/** "100 Feet Road, Indiranagar", city and pincode; null when Google names nothing smaller than a state. */
export function placeFrom(parts: AddressPart[]): Place | null {
  const first = (types: string[]) =>
    types.map((type) => parts.find((p) => p.text && p.types.includes(type))?.text).find(Boolean);

  const route = first(['route']);
  const street = route && !/^unnamed road$/i.test(route) ? route : null;
  const area =
    [...new Set([street, first(AREA_TYPES)])].filter(Boolean).join(', ') || first(CITY_TYPES);
  if (!area) return null;
  const pincode = first(['postal_code'])?.replace(/\s/g, '') ?? '';
  return {
    area: area.slice(0, MAX_AREA),
    city: first(CITY_TYPES)?.slice(0, MAX_CITY) ?? null,
    pincode: /^[1-9]\d{5}$/.test(pincode) ? pincode : null
  };
}

/** `place`, with a missing city or pincode taken from `other`. */
export function fillGaps(place: Place | null, other: Place | null): Place | null {
  if (!place || !other) return place ?? other;
  return {
    area: place.area,
    city: place.city ?? other.city,
    pincode: place.pincode ?? other.pincode
  };
}
