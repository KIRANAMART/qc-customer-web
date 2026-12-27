// Page-level auth decisions for proxy.ts (KAN-168), kept pure so they are unit tested.

/** Pages only for signed-in customers. Login screens and shop pages stay public. */
export const PROTECTED_PREFIXES = ['/account', '/complete-profile'] as const;

/** Account, login and not-serviceable pages: never indexed (also noindex in their metadata). */
export const NOINDEX_PREFIXES = [
  '/account',
  '/complete-profile',
  '/login',
  '/reset-password',
  '/verify-email',
  '/logged-out',
  '/not-serviceable'
] as const;

const matches = (pathname: string, prefixes: readonly string[]) =>
  prefixes.some((p) => pathname === p || pathname.startsWith(`${p}/`));

export const isProtectedPath = (pathname: string) => matches(pathname, PROTECTED_PREFIXES);
export const isNoindexPath = (pathname: string) => matches(pathname, NOINDEX_PREFIXES);

export interface GuardInput {
  pathname: string;
  /** "?a=b" or "". */
  search: string;
  method: string;
  hasAccessToken: boolean;
  hasSessionFlag: boolean;
  /** The backend could not renew the session a moment ago. */
  refreshPaused: boolean;
}

/** Where to send a page request instead, or null to let it through. */
export function authRedirectFor(input: GuardInput): string | null {
  const { pathname, search, method, hasAccessToken, hasSessionFlag, refreshPaused } = input;
  if (method !== 'GET' || pathname.startsWith('/api/')) return null;
  const here = `${pathname}${search}`;
  // Access token ran out (15 min) but the session lives: refresh, then come back here.
  if (!hasAccessToken && hasSessionFlag && !refreshPaused) {
    return `/api/auth/refresh?next=${encodeURIComponent(here)}`;
  }
  if (!hasAccessToken && isProtectedPath(pathname)) {
    const reason = hasSessionFlag ? '&reason=unavailable' : '';
    return `/login?next=${encodeURIComponent(here)}${reason}`;
  }
  return null;
}
