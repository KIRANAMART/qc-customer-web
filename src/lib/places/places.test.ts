import { describe, expect, it } from 'vitest';
import { getPlacesProvider } from './index';

const places = getPlacesProvider({ APP_ENV: 'local' });

describe('places', () => {
  it('finds areas by name, city or pincode, at most five', async () => {
    const indira = await places.search('indira');
    expect(indira.places.map((p) => p.title)).toEqual([
      'Indiranagar',
      'Indiranagar Metro Station',
      'Indira Nagar'
    ]);
    expect((await places.search('562110')).places[0]?.title).toBe('Devanahalli');
    expect((await places.search('bengaluru')).places).toHaveLength(5);
    expect((await places.search('indrangr')).places).toEqual([]);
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
    await expect(production.search('indira')).rejects.toMatchObject({ code: 'PLACES_UNAVAILABLE' });
  });
});
