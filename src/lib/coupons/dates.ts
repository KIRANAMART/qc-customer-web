const IST = 'Asia/Kolkata';
const HALF_YEAR = 182 * 24 * 3600 * 1000;

const day = new Intl.DateTimeFormat('en-IN', { timeZone: IST, day: 'numeric', month: 'long' });
const dayAndYear = new Intl.DateTimeFormat('en-IN', {
  timeZone: IST,
  day: 'numeric',
  month: 'long',
  year: 'numeric'
});
const time = new Intl.DateTimeFormat('en-GB', {
  timeZone: IST,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23'
});

/** Indian time: "5 January", "31 December, 18:00". The year only when it is not clear. */
function text(iso: string, usual: string, now: number): string {
  const at = new Date(iso);
  const date = (Math.abs(at.getTime() - now) > HALF_YEAR ? dayAndYear : day).format(at);
  const clock = time.format(at);
  return clock === usual ? date : `${date}, ${clock}`;
}

/** A coupon starts at midnight, if nothing else is said. */
export const startText = (iso: string, now = Date.now()) => text(iso, '00:00', now);
/** And ends with the day. */
export const endText = (iso: string, now = Date.now()) => text(iso, '23:59', now);
