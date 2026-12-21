// KAN-174: headers the customer web passes on when it calls the backend auth API for a browser.
// The backend sees the customer web pod (through Kong) as its client, so without these every customer
// would share one IP: the per-IP OTP limit (20 codes/hour) would block everyone after 20 requests.
// The backend trusts X-Forwarded-For only from the cluster network (TRUSTED_PROXIES, KAN-170).
import { headers } from 'next/headers';

const IP = /^[0-9a-fA-F:.]{2,45}$/;

/**
 * Browser IP: the LAST X-Forwarded-For entry, the one our ingress (Traefik) added. Earlier entries
 * come from the client and could be made up to dodge the OTP limits.
 */
export function browserIp(incoming: Headers): string | null {
  const hops = (incoming.get('x-forwarded-for') ?? '')
    .split(',')
    .map((h) => h.trim())
    .filter(Boolean);
  const ip = hops.at(-1) ?? incoming.get('x-real-ip')?.trim();
  return ip && IP.test(ip) ? ip : null;
}

/** X-Forwarded-For (browser IP) and X-Request-Id of the request being handled, if any. */
export function forwardedHeadersFrom(incoming: Headers): Record<string, string> {
  const out: Record<string, string> = {};
  const ip = browserIp(incoming);
  if (ip) out['X-Forwarded-For'] = ip;
  const requestId = incoming.get('x-request-id');
  if (requestId) out['X-Request-Id'] = requestId;
  return out;
}

/** Same, read from the current route handler / server component request. */
export async function currentForwardedHeaders(): Promise<Record<string, string>> {
  try {
    return forwardedHeadersFrom(await headers());
  } catch {
    // Outside a request (unit tests, build time): nothing to forward.
    return {};
  }
}
