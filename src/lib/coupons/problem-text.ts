// One text for each reason why a coupon can't be used (wireframe PRC-W3.4).
import { rupees } from '@/lib/shop/money';
import { timesText } from './coupon-text';
import { endText, startText } from './dates';
import type { CouponProblem } from './types';

const whole = new Intl.NumberFormat('en-IN');

type Texts = Record<CouponProblem['code'], (code: string, p: CouponProblem) => string>;

const allPlaced = (limit: number) =>
  limit === 1
    ? 'The only order with it is placed.'
    : `All ${whole.format(limit)} orders with it are placed.`;

const gone = (code: string) => `${code} is not available any more.`;

/** After a code was typed, or "Use" was tapped. */
const REFUSED = {
  COUPON_NOT_FOUND: () => "We don't know this code. Check the letters and numbers.",
  COUPON_INACTIVE: gone,
  COUPON_NOT_STARTED: (code, { starts_at: at }) =>
    at ? `${code} starts on ${startText(at)}.` : `${code} has not started yet.`,
  COUPON_EXPIRED: (code, { ends_at: at }) =>
    at ? `${code} ended on ${endText(at)}.` : `${code} has ended.`,
  COUPON_NOT_HERE: (code) => `${code} doesn't work for this address. It is for some areas only.`,
  COUPON_USED_UP: (code, { limit }) => `${code} is used up.${limit ? ` ${allPlaced(limit)}` : ''}`,
  COUPON_ALREADY_USED: (code, { limit }) =>
    `You have used ${code} already.${limit ? ` It works ${timesText(limit)} for each customer.` : ''}`,
  COUPON_MIN_ORDER: (code, { missing_paise: missing, min_order_paise: min }) =>
    `Add ${rupees(missing ?? 0)} more to use ${code}. It needs ${rupees(min ?? 0)} of items, you have ${rupees((min ?? 0) - (missing ?? 0))}.`
} satisfies Texts;

export const refusedText = (code: string, problem: CouponProblem) =>
  (REFUSED as Texts)[problem.code](code, problem);

const TAKEN_OFF: Partial<Record<CouponProblem['code'], (code: string) => [string, string]>> = {
  COUPON_EXPIRED: (code) => [`${code} ended.`, 'We took it off your cart.'],
  COUPON_USED_UP: (code) => [`${code} is used up.`, 'We took it off your cart.'],
  COUPON_NOT_HERE: (code) => [
    `${code} doesn't work for this address.`,
    'We took it off your cart.'
  ],
  COUPON_ALREADY_USED: (code) => [`${code} was taken off.`, 'You used it in an earlier order.']
};

/** A coupon that was in the cart: what happened, and what we did. */
export const takenOffText = (code: string, problem: CouponProblem): [string, string] =>
  TAKEN_OFF[problem.code]?.(code) ?? [gone(code), 'We took it off your cart.'];

/** Too many wrong codes, or the answer did not come. */
export function failedText(error: { code?: string; retryAfter?: number }): string {
  if (error.code === 'COUPON_TOO_MANY_TRIES' || error.code === 'RATE_LIMITED') {
    const minutes = Math.max(1, Math.ceil((error.retryAfter ?? 60) / 60));
    const again = `Try again in ${minutes} ${minutes === 1 ? 'minute' : 'minutes'}.`;
    return error.code === 'RATE_LIMITED'
      ? `Too many tries. ${again}`
      : `Too many wrong codes. ${again} You can still use a coupon from the list.`;
  }
  return "We couldn't check the code. Look at your connection and try again.";
}
