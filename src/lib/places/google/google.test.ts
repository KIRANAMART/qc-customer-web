import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { googlePlacesProvider } from './index';

const KEY = 'server-secret';
const door = { latitude: 12.9719, longitude: 77.6412 };
const log = vi.spyOn(console, 'error');
beforeEach(() => void log.mockReset());
afterEach(() => vi.unstubAllGlobals());

/** Answers by host and path, and remembers the requests. */
function google(answers: Record<string, unknown>) {
  const fetchFn = vi.fn<typeof fetch>(async (input) => {
    const url = new URL(String(input));
    const answer = answers[url.host + url.pathname];
    return answer instanceof Response ? answer.clone() : Response.json(answer);
  });
  return { places: googlePlacesProvider(KEY, fetchFn), fetchFn };
}
const AUTOCOMPLETE = 'places.googleapis.com/v1/places:autocomplete';
const DETAILS = 'places.googleapis.com/v1/places/p1';
const GEOCODE = 'maps.googleapis.com/maps/api/geocode/json';

const old = (long_name: string, ...types: string[]) => ({ long_name, short_name: '', types });
const part = (longText: string, ...types: string[]) => ({ longText, shortText: '', types });
const suggestion = (placeId: string, main: string, second: string | null, ...types: string[]) => ({
  placePrediction: {
    placeId,
    types,
    structuredFormat: {
      mainText: { text: main, matches: [] },
      ...(second && { secondaryText: { text: second } })
    }
  }
});

describe('search', () => {
  it('asks for places in India near the kept location, in one session', async () => {
    const { places, fetchFn } = google({
      [AUTOCOMPLETE]: {
        suggestions: [
          suggestion('p1', 'Indiranagar', 'Bengaluru, Karnataka', 'sublocality'),
          suggestion('p2', 'Karnataka', null, 'administrative_area_level_1'),
          suggestion('p3', 'Indira Canteen', null, 'restaurant')
        ]
      }
    });
    expect(await places.search('indira', { near: door, session: 's1' })).toEqual({
      places: [
        { id: 'p1', title: 'Indiranagar', subtitle: 'Bengaluru, Karnataka' },
        { id: 'p3', title: 'Indira Canteen', subtitle: '' }
      ],
      attribution: 'Google Maps'
    });
    const init = fetchFn.mock.calls[0]![1]!;
    expect(new Headers(init.headers).get('x-goog-api-key')).toBe(KEY);
    expect(new Headers(init.headers).get('x-goog-fieldmask')).not.toContain('*');
    expect(JSON.parse(String(init.body))).toMatchObject({
      input: 'indira',
      sessionToken: 's1',
      includedRegionCodes: ['in'],
      locationBias: { circle: { center: door, radius: 50_000 } }
    });
  });

  it('without a location looks at all of India, not around our server', async () => {
    const { places, fetchFn } = google({ [AUTOCOMPLETE]: {} });
    const result = await places.search('xyzq', { near: null, session: 's1' });
    expect(result.places).toEqual([]);
    const body = JSON.parse(String(fetchFn.mock.calls[0]![1]!.body));
    expect(body.locationBias.rectangle.low).toEqual({ latitude: 6, longitude: 68 });
  });
});

describe('details', () => {
  it('ends the session and reads point, address and kind', async () => {
    const { places, fetchFn } = google({
      [DETAILS]: {
        location: { latitude: 12.97834567, longitude: 77.6386 },
        types: ['subway_station', 'point_of_interest', 'establishment'],
        addressComponents: [
          part('Chinmaya Mission Hospital Road', 'route'),
          part('Hoysala Nagar', 'sublocality', 'sublocality_level_2'),
          part('Indiranagar', 'sublocality', 'sublocality_level_1'),
          part('Bengaluru', 'locality'),
          part('560038', 'postal_code')
        ]
      }
    });
    expect(await places.details('p1', 's1')).toEqual({
      point: { latitude: 12.978346, longitude: 77.6386 },
      place: {
        area: 'Chinmaya Mission Hospital Road, Indiranagar',
        city: 'Bengaluru',
        pincode: '560038'
      },
      kind: 'building'
    });
    const [url, init] = fetchFn.mock.calls[0]!;
    expect(new URL(String(url)).searchParams.get('sessionToken')).toBe('s1');
    // Only the cheapest price group: displayName would double the price.
    expect(new Headers(init!.headers).get('x-goog-fieldmask')).toBe(
      'location,addressComponents,types'
    );
    expect(fetchFn).toHaveBeenCalledOnce();
  });

  it('an area without a pincode takes the one of its middle, and lives without it', async () => {
    const area = {
      location: door,
      types: ['sublocality_level_1', 'sublocality', 'political'],
      addressComponents: [part('Indiranagar', 'sublocality_level_1'), part('Bengaluru', 'locality')]
    };
    const address_components = [
      old('100 Feet Road', 'route'),
      old('Bengaluru', 'locality'),
      old('560 038', 'postal_code')
    ];
    const { places } = google({
      [DETAILS]: area,
      [GEOCODE]: { status: 'OK', results: [{ address_components }] }
    });
    const place = { area: 'Indiranagar', city: 'Bengaluru', pincode: '560038' };
    expect(await places.details('p1', 's1')).toEqual({ point: door, place, kind: 'area' });

    const denied = google({ [DETAILS]: area, [GEOCODE]: { status: 'REQUEST_DENIED' } });
    expect(await denied.places.details('p1', 's1')).toMatchObject({
      place: { ...place, pincode: null }
    });
  });
});

describe('reverse', () => {
  it('takes the most exact address, and gaps from the wider ones', async () => {
    const { places } = google({
      [GEOCODE]: {
        status: 'OK',
        results: [
          { address_components: [old('XJCR+QF', 'plus_code'), old('India', 'country')] },
          {
            address_components: [
              old('Unnamed Road', 'route'),
              old('Minicoy', 'locality'),
              old('Lakshadweep', 'administrative_area_level_1')
            ]
          },
          { address_components: [old('682559', 'postal_code'), old('Minicoy', 'locality')] }
        ]
      }
    });
    expect(await places.reverse(door)).toEqual({
      area: 'Minicoy',
      city: 'Minicoy',
      pincode: '682559'
    });
  });

  it('knows no address at sea', async () => {
    const sea = google({ [GEOCODE]: { status: 'ZERO_RESULTS', results: [] } });
    expect(await sea.places.reverse(door)).toBeNull();
    const country = { address_components: [old('India', 'country')] };
    const wide = google({ [GEOCODE]: { status: 'OK', results: [country] } });
    expect(await wide.places.reverse(door)).toBeNull();
  });
});

describe('when Google fails', () => {
  const unavailable = { code: 'PLACES_UNAVAILABLE' };

  it('the log has the reason, the customer our own words', async () => {
    const refused = { error: { status: 'PERMISSION_DENIED', message: 'IP not allowed' } };
    const { places } = google({
      [AUTOCOMPLETE]: Response.json(refused, { status: 403 }),
      [GEOCODE]: { status: 'OVER_DAILY_LIMIT' }
    });
    const error = await places.search('abc', { near: null, session: 's' }).catch((e: unknown) => e);
    expect(error).toMatchObject(unavailable);
    expect(String(error)).not.toContain('IP');
    await expect(places.reverse(door)).rejects.toMatchObject(unavailable);
    const logged = JSON.stringify(log.mock.calls);
    expect(logged).toContain('PERMISSION_DENIED IP not allowed');
    expect(logged).toContain('OVER_DAILY_LIMIT');
  });

  it('neither the key nor the position is ever logged', async () => {
    const failing = vi.fn<typeof fetch>(async (url) => {
      throw new TypeError(`fetch failed: ${String(url)}`);
    });
    await expect(googlePlacesProvider(KEY, failing).reverse(door)).rejects.toMatchObject(
      unavailable
    );
    const logged = JSON.stringify(log.mock.calls);
    expect(logged).toContain('no answer (TypeError)');
    expect(logged).not.toContain(KEY);
    expect(logged).not.toContain('12.9719');
  });

  it('an answer we do not know is a failure', async () => {
    const { places } = google({ [DETAILS]: { location: 'somewhere' } });
    await expect(places.details('p1', 's')).rejects.toMatchObject(unavailable);
  });
});
