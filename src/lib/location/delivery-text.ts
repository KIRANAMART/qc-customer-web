// One wording for the delivery state: header, picker, address cards (wireframe STR-W4).
import type { Delivery } from './types';

const TIME_ZONE = 'Asia/Kolkata';
const time = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit'
});
const day = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE });
const weekday = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE,
  weekday: 'short',
  day: 'numeric',
  month: 'short'
});
const month = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'UTC',
  month: 'long',
  year: 'numeric'
});

const DAY_MS = 86_400_000;

/** "at 06:00", "tomorrow at 06:00", "on Fri, 25 Dec at 06:00" in Indian time. */
export function openingText(iso: string, now = new Date()): string {
  const opens = new Date(iso);
  const at = `at ${time.format(opens)}`;
  if (day.format(opens) === day.format(now)) return at;
  if (day.format(opens) === day.format(new Date(now.getTime() + DAY_MS))) return `tomorrow ${at}`;
  return `on ${weekday.format(opens)} ${at}`;
}

/** First line of the header, and the delivery line of an address. */
export function deliveryHeadline(delivery: Delivery, now = new Date()): string {
  switch (delivery.reason) {
    case null:
      return `Delivery in ${delivery.etaMinutes ?? 15} minutes`;
    case 'closed':
      return delivery.nextOpeningAt
        ? `Opens ${openingText(delivery.nextOpeningAt, now)}`
        : 'Closed right now';
    case 'coming_soon':
      return 'Coming soon';
    case 'outside':
      return 'Not delivering here yet';
  }
}

/** "2027-01" -> "January 2027" */
export function launchMonthText(yearMonth: string): string {
  return month.format(new Date(`${yearMonth}-01T00:00:00Z`));
}
