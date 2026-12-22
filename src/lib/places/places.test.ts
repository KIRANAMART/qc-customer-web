import { describe, expect, it } from 'vitest';
import { getPlacesProvider } from './index';

const places = getPlacesProvider({ APP_ENV: 'local' });
const options = { near: null, session: 's1' };

describe('places', () => {
  it('finds areas by name, city or pincode, at most five', async () => {
    const indira = await places.search('indira', options);
    expect(indira.places.map((p) => p.title)).toEqual([
      'Indiranagar',
      'Indiranagar Metro Station',
      'Indira Nagar'
    ]);
    expect((await places.search('562110', options)).places[0]?.title).toBe('Devanahalli');
    expect((await places.search('bengaluru', options)).places).toHaveLength(5);
    expect((await places.search('indrangr', options)).places).toEqual([]);
  });

  it('opens a found place, and nothing else', async () => {
    const [first] = (await places.search('indira', options)).places;
    expect(await places.details(first!.id, 's1')).toEqual({
      point: { latitude: 12.9719, longitude: 77.6412 },
      place: { area: 'Indiranagar', city: 'Bengaluru', pincode: '560038' },
      kind: 'area'
    });
    await expect(places.details('nope', 's1')).rejects.toMatchObject({
      code: 'PLACES_UNAVAILABLE'
    });
  });

  it('names a point after the nearest area, or not at all', async () => {
    expect(await places.reverse({ latitude: 12.9725, longitude: 77.6405 })).toEqual({
      area: 'Indiranagar',
      city: 'Bengaluru',
      pincode: '560038'
    });
    expect(await places.reverse({ latitude: 20, longitude: 80 })).toBeNull();
  });

  it('never uses the test list in production', async () => {
    const production = getPlacesProvider({ APP_ENV: 'production' });
    await expect(production.search('indira', options)).rejects.toMatchObject({
      code: 'PLACES_UNAVAILABLE'
    });
    // Google without its key is not the test list either.
    const noKey = getPlacesProvider({ APP_ENV: 'production', MAP_PROVIDER: 'google' });
    await expect(noKey.search('indira', options)).rejects.toMatchObject({
      code: 'PLACES_UNAVAILABLE'
    });
  });
});
