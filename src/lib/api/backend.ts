// Typed client for the backend /customer/v1 API (KAN-46). Types come from @kiranamart/api-customer,
// generated from qc-backend's openapi/customer-v1.json: never write backend types or fetch calls by hand.
// Server-side only (route handlers, server components): CUSTOMER_API_URL is not exposed to the browser.
import { createCustomerApiClient, type CustomerApiClient } from '@kiranamart/api-customer';

type Env = Record<string, string | undefined>;

/** http://localhost:8001 + /customer/v1, without a trailing slash. */
export function customerApiBaseUrl(env: Env = process.env): string {
  const host = (env.CUSTOMER_API_URL ?? 'http://localhost:8001').replace(/\/+$/, '');
  return `${host}/customer/v1`;
}

export function createBackendClient(
  options: { env?: Env; fetch?: (request: Request) => Promise<Response> } = {}
): CustomerApiClient {
  return createCustomerApiClient({
    baseUrl: customerApiBaseUrl(options.env),
    ...(options.fetch ? { fetch: options.fetch } : {})
  });
}
