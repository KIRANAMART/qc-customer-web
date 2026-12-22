// Cookies of the chosen location (KAN-266). Server only.
//   qc_cust_loc        place, exact point, store and time of the check; httpOnly, 30 days
//   qc_cust_loc_browse "Look around the shop anyway"; until the browser closes
//   qc_cust_loc_notify pincodes with a "Notify me", so the form is not shown twice; no number inside
//   qc_cust_loc_asked  the picker opened by itself once (written by the browser, not secret)
// The delivery result in the cookie is only for showing pages: checkout asks the backend again.
import type { NextResponse } from 'next/server';
import { chosenLocationSchema } from './schemas';
import type { ChosenLocation } from './types';

export const LOCATION_COOKIE = 'qc_cust_loc';
export const BROWSE_COOKIE = 'qc_cust_loc_browse';
export const NOTIFY_COOKIE = 'qc_cust_loc_notify';

const DAY = 86_400;
const MAX_PINCODES = 20;
const base = { httpOnly: true, secure: true, sameSite: 'lax' as const, path: '/' };

export function parseLocation(value: string | undefined): ChosenLocation | null {
  if (!value) return null;
  try {
    return chosenLocationSchema.parse(JSON.parse(value));
  } catch {
    return null;
  }
}

export function setLocationCookie(res: NextResponse, location: ChosenLocation): void {
  res.cookies.set(LOCATION_COOKIE, JSON.stringify(location), { ...base, maxAge: 30 * DAY });
}

/** Another place: looking around was agreed for the old one. */
export function clearBrowseCookie(res: NextResponse): void {
  res.cookies.set(BROWSE_COOKIE, '', { ...base, maxAge: 0 });
}

export function setBrowseCookie(res: NextResponse): void {
  res.cookies.set(BROWSE_COOKIE, '1', base);
}

export function parseNotified(value: string | undefined): string[] {
  return (value ?? '').split('.').filter((p) => /^\d{6}$/.test(p));
}

export function addNotifiedCookie(res: NextResponse, current: string | undefined, pincode: string) {
  const pincodes = [pincode, ...parseNotified(current).filter((p) => p !== pincode)];
  res.cookies.set(NOTIFY_COOKIE, pincodes.slice(0, MAX_PINCODES).join('.'), {
    ...base,
    maxAge: 365 * DAY
  });
}
