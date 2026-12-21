// Screen texts for auth errors (wireframe IAM-W5). Errors never say whether an account exists.
import { isAuthApiError } from '../api/auth-api-error';
import { formatSeconds } from '../hooks/use-countdown';

/** " Request id 7f3a91c2." for support, when the server gave one. */
export function requestIdSuffix(e: unknown): string {
  return isAuthApiError(e) && e.requestId ? ` Request id ${e.requestId}.` : '';
}

/** Network, 5xx or anything unknown. */
export function genericError(action: string, e: unknown): string {
  return `Couldn't ${action}. Check your connection and try again.${requestIdSuffix(e)}`;
}

/** "The code is incorrect. 4 attempts left." -> 4 (the backend puts the count in the text). */
export function attemptsLeft(message: string): number | null {
  const match = /(\d+) attempts? left/i.exec(message);
  return match ? Number(match[1]) : null;
}

export function waitText(seconds: number): string {
  return formatSeconds(seconds);
}
