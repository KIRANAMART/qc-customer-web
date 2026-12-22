/** Written by the browser when the picker opened by itself, so that happens only once. */
export const ASKED_COOKIE = 'qc_cust_loc_asked';

export function rememberAsked(): void {
  document.cookie = `${ASKED_COOKIE}=1; path=/; max-age=31536000; samesite=lax; secure`;
}
