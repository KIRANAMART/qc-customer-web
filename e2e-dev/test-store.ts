// A store of its own for the location and shop tests (KAN-270, KAN-384), set up through the admin API: open all day,
// 1 km around its pin on the island of Minicoy, about 400 km from the mainland. City and store are
// made once and used again; the store is closed after every run, so nobody can order there.
import type { StaffApi } from './staff-api';

export const STORE_POINT = { latitude: 8.2741, longitude: 73.0496 };

const CITY = {
  name: 'Test City Shop',
  code: 'ZZX',
  state: 'Lakshadweep',
  expected_launch_on: null,
  ...STORE_POINT
};
const STORE = {
  name: 'Test Shop Minicoy',
  type: 'company',
  franchise_partner: null,
  building_street: 'Test jetty 1',
  area: 'Minicoy',
  pincode: '682559',
  landmark: null,
  contact_name: 'E2E Contact',
  contact_phone: '+919800000270',
  contact_email: null,
  ...STORE_POINT
};

interface Row {
  id: string;
  name: string;
  code: string;
  status: string;
  version: number;
}

export class TestStore {
  private constructor(
    private readonly api: StaffApi,
    private readonly id: string
  ) {}

  /** Makes sure the store takes orders right now. */
  static async open(api: StaffApi): Promise<TestStore> {
    const cities = await api.call<Row[]>('GET', `/stores/cities?search=${CITY.code}`);
    const city =
      cities.find((c) => c.code === CITY.code) ??
      (await api.call<Row>('POST', '/stores/cities', CITY));
    const stores = await api.call<Row[]>('GET', `/stores?city_id=${city.id}`);
    const store =
      stores.find((s) => s.name === STORE.name) ??
      (await api.call<Row>('POST', '/stores', { ...STORE, city_id: city.id }));

    if (store.status === 'setup') {
      await api.call('PUT', `/stores/${store.id}/service-area`, {
        mode: 'radius',
        radius_km: 1,
        version: await savedVersion(api, `/stores/${store.id}/service-area`, 'area')
      });
      const day = { mode: 'all_day', opens_at: null, closes_at: null };
      await api.call('PUT', `/stores/${store.id}/timings`, {
        days: [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({ weekday, ...day })),
        version: await savedVersion(api, `/stores/${store.id}/timings`, 'hours')
      });
    }
    if (store.status !== 'open') await api.call('POST', `/stores/${store.id}/open`);
    if (city.status !== 'live') {
      const { version } = await api.call<Row>('GET', `/stores/cities/${city.id}`);
      await api.call('PATCH', `/stores/cities/${city.id}`, { ...CITY, status: 'live', version });
    }
    return new TestStore(api, store.id);
  }

  async close(): Promise<void> {
    await this.api.call('POST', `/stores/${this.id}/close`, { reason: 'planned_maintenance' });
  }
}

/** Null as long as nothing is saved; the store may be left half made by a run that broke. */
async function savedVersion(api: StaffApi, path: string, part: 'area' | 'hours') {
  const data = await api.call<Record<string, { version?: number } | null>>('GET', path);
  return data[part]?.version ?? null;
}
