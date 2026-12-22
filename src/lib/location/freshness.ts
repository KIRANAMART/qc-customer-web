import type { ChosenLocation } from './types';

const RECHECK_AFTER_MS = 10 * 60_000;

/** Stores open, close and grow: an answer is good for 10 minutes, or until the opening time. */
export function needsRecheck(location: ChosenLocation, now = Date.now()): boolean {
  const { nextOpeningAt } = location.delivery;
  if (nextOpeningAt && Date.parse(nextOpeningAt) <= now) return true;
  return now - Date.parse(location.checkedAt) > RECHECK_AFTER_MS;
}
