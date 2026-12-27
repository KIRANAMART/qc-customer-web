// The admin API of the backend, signed in as the E2E staff user: sets up what the tests need (KAN-384).
import { request, type APIRequestContext } from '@playwright/test';

/** Backend behind Kong. */
const API_URL = process.env.E2E_API_URL ?? 'https://api.130-210-93-66.sslip.io';

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set. See e2e-dev/README.md.`);
  return value;
}

export class StaffApi {
  private constructor(private readonly api: APIRequestContext) {}

  /** The backend allows 5 sign-ins a minute: one for each test file. */
  static async signIn(): Promise<StaffApi> {
    const login = await request.newContext({ extraHTTPHeaders: { Accept: 'application/json' } });
    const { access_token } = await new StaffApi(login).call<{ access_token: string }>(
      'POST',
      '/auth/login',
      {
        identifier: required('E2E_STAFF_IDENTIFIER'),
        password: required('E2E_STAFF_PASSWORD')
      }
    );
    await login.dispose();
    return new StaffApi(
      await request.newContext({
        extraHTTPHeaders: { Accept: 'application/json', Authorization: `Bearer ${access_token}` }
      })
    );
  }

  /** One call to /admin/v1; answers its `data`. */
  async call<T>(method: string, path: string, data?: object): Promise<T> {
    const res = await this.api.fetch(`${API_URL}/admin/v1${path}`, { method, data });
    // The path only: the login body holds a password.
    if (!res.ok()) throw new Error(`${method} ${path}: ${res.status()} ${await res.text()}`);
    return ((await res.json()) as { data: T }).data;
  }

  dispose = () => this.api.dispose();
}
