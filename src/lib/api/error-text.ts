import { ApiError } from './errors';

/** " Request id 7f3a91c2." for support, when there is one. */
export function requestIdText(e: unknown): string {
  return e instanceof ApiError && e.requestId ? ` Request id ${e.requestId}.` : '';
}
