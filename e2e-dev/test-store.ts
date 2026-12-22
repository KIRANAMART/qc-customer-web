// A store of its own for the location test (KAN-270), set up through the admin API: open all day,
// 1 km around its pin on the island of Minicoy, about 400 km from the mainland. City and store are
// made once and used again; the store is closed after every run, so nobody can order there.
import { request, type APIRequestContext } from '@playwright/test';

/** Backend behind Kong. */
const API_URL = process.env.E2E_API_URL ?? 'https://api.130-210-93-66.sslip.io';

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

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set. See e2e-dev/README.md.`);
  return value;
}

export class TestStore {
  private constructor(
    private readonly api: APIRequestContext,
    private readonly id: string
  ) {}

  /** Signs in as staff and makes sure the store takes orders right now. */
  static async open(): Promise<TestStore> {
    const login = await request.newContext({ extraHTTPHeaders: { Accept: 'application/json' } });
    const { access_token } = await call<{ access_token: string }>(login, 'POST', '/auth/login', {
      identifier: required('E2E_STAFF_IDENTIFIER'),
      password: required('E2E_STAFF_PASSWORD')
    });
    await login.dispose();
    const api = await request.newContext({
      extraHTTPHeaders: { Accept: 'application/json', Authorization: `Bearer ${access_token}` }
    });

    const cities = await call<Row[]>(api, 'GET', `/stores/cities?search=${CITY.code}`);
    const city =
      cities.find((c) => c.code === CITY.code) ??
      (await call<Row>(api, 'POST', '/stores/cities', CITY));
    const stores = await call<Row[]>(api, 'GET', `/stores?city_id=${city.id}`);
    const store =
      stores.find((s) => s.name === STORE.name) ??
      (await call<Row>(api, 'POST', '/stores', { ...STORE, city_id: city.id }));

    if (store.status === 'setup') {
      await call(api, 'PUT', `/stores/${store.id}/service-area`, {
        mode: 'radius',
        radius_km: 1,
        version: await savedVersion(api, `/stores/${store.id}/service-area`, 'area')
      });
      const day = { mode: 'all_day', opens_at: null, closes_at: null };
      await call(api, 'PUT', `/stores/${store.id}/timings`, {
        days: [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({ weekday, ...day })),
        version: await savedVersion(api, `/stores/${store.id}/timings`, 'hours')
      });
    }
    if (store.status !== 'open') await call(api, 'POST', `/stores/${store.id}/open`);
    if (city.status !== 'live') {
      const { version } = await call<Row>(api, 'GET', `/stores/cities/${city.id}`);
      await call(api, 'PATCH', `/stores/cities/${city.id}`, { ...CITY, status: 'live', version });
    }
    return new TestStore(api, store.id);
  }

  async close(): Promise<void> {
    await call(this.api, 'POST', `/stores/${this.id}/close`, { reason: 'planned_maintenance' });
  }

  dispose = () => this.api.dispose();
}

/** Null as long as nothing is saved; the store may be left half made by a run that broke. */
async function savedVersion(api: APIRequestContext, path: string, part: 'area' | 'hours') {
  const data = await call<Record<string, { version?: number } | null>>(api, 'GET', path);
  return data[part]?.version ?? null;
}

async function call<T>(
  api: APIRequestContext,
  method: string,
  path: string,
  data?: object
): Promise<T> {
  const res = await api.fetch(`${API_URL}/admin/v1${path}`, { method, data });
  // The path only: the login body holds a password.
  if (!res.ok()) throw new Error(`${method} ${path}: ${res.status()} ${await res.text()}`);
  return ((await res.json()) as { data: T }).data;
}
