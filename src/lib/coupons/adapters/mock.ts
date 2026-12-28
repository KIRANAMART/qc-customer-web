// Mock coupons (KAN-447) for local work and Playwright, with the rules of the backend (its
// docs/coupons.md). In the list: FRESH20, SAVE50, BIG120. By code only: SORRY75. Refused:
//   DIWALI25 ended       NEWYEAR100 not started   RAIN20 switched off   HSR30 other areas
//   DELHI40 used up      THANKS30 used before, only when signed in
// Any other code is unknown. TOOMANY99 answers like after ten wrong codes, SERVER500 like a backend
// that is down.
import { ApiError } from '@/lib/api/errors';
import type {
  CouponAdapter,
  CouponCheck,
  CouponContext,
  CouponProblem,
  ShopCoupon
} from '../types';

const DAY = 24 * 3600 * 1000;
const IST = 5.5 * 3600 * 1000;

/** A time of the day in India, some days from now. */
function moment(days: number, time: string): string {
  const day = new Date(Date.now() + IST + days * DAY).toISOString().slice(0, 10);
  return new Date(`${day}T${time}+05:30`).toISOString();
}

interface MockCoupon {
  coupon: Omit<ShopCoupon, 'ends_at'>;
  /** Days until it ends, below 0 when it has ended. */
  days: number;
  listed?: boolean;
  refused?: CouponProblem['code'];
}

const base = {
  type: 'flat',
  amount_paise: null,
  percent: null,
  max_discount_paise: null,
  per_customer_limit: 1,
  city_names: null,
  only_some_areas: false
} as const;

const off = (code: string, rupees: number, from: number, more: Partial<ShopCoupon> = {}) => ({
  ...base,
  code,
  amount_paise: rupees * 100,
  min_order_paise: from * 100,
  ...more
});

const COUPONS: MockCoupon[] = [
  {
    coupon: {
      ...base,
      code: 'FRESH20',
      type: 'percent',
      percent: 20,
      max_discount_paise: 10_000,
      min_order_paise: 19_900,
      city_names: ['Bengaluru']
    },
    days: 8,
    listed: true
  },
  { coupon: off('SAVE50', 50, 299, { per_customer_limit: 3 }), days: 18, listed: true },
  { coupon: off('BIG120', 120, 799), days: 34, listed: true },
  { coupon: off('SORRY75', 75, 149), days: 93 },
  { coupon: off('DIWALI25', 25, 0), days: -46, refused: 'COUPON_EXPIRED' },
  { coupon: off('NEWYEAR100', 100, 599), days: 10, refused: 'COUPON_NOT_STARTED' },
  { coupon: off('RAIN20', 20, 199), days: 3, refused: 'COUPON_INACTIVE' },
  { coupon: off('HSR30', 30, 199), days: 3, refused: 'COUPON_NOT_HERE' },
  { coupon: off('DELHI40', 40, 249), days: 3, refused: 'COUPON_USED_UP' },
  { coupon: off('THANKS30', 30, 199), days: 30, refused: 'COUPON_ALREADY_USED' }
];

const toCoupon = ({ coupon, days }: MockCoupon): ShopCoupon => ({
  ...coupon,
  ends_at: moment(days, '23:59:59')
});

const savingOn = (coupon: MockCoupon['coupon'], total: number) =>
  coupon.type === 'flat'
    ? (coupon.amount_paise ?? 0)
    : Math.min(
        Math.floor((total * (coupon.percent ?? 0)) / 10_000) * 100,
        coupon.max_discount_paise ?? Infinity
      );

const problem = (code: CouponProblem['code'], more: Partial<CouponProblem> = {}) => ({
  code,
  starts_at: null,
  ends_at: null,
  limit: null,
  min_order_paise: null,
  missing_paise: null,
  ...more
});

function problemOf(one: MockCoupon | undefined, context: CouponContext): CouponProblem | null {
  if (!one) return problem('COUPON_NOT_FOUND');
  const { coupon, days, refused } = one;
  switch (refused) {
    case 'COUPON_EXPIRED':
      return problem(refused, { ends_at: moment(days, '23:59:59') });
    case 'COUPON_NOT_STARTED':
      return problem(refused, { starts_at: moment(3, '18:00:00') });
    case 'COUPON_USED_UP':
      return problem(refused, { limit: 500 });
    case 'COUPON_ALREADY_USED':
      if (context.accessToken) return problem(refused, { limit: coupon.per_customer_limit });
      break;
    case undefined:
      break;
    default:
      return problem(refused);
  }
  const missing = coupon.min_order_paise - context.itemTotalPaise;
  return missing > 0
    ? problem('COUPON_MIN_ORDER', {
        min_order_paise: coupon.min_order_paise,
        missing_paise: missing
      })
    : null;
}

export const mockCoupons: CouponAdapter = {
  async list(context) {
    return COUPONS.filter(({ listed }) => listed)
      .map((one) => {
        const missing = problemOf(one, context)?.missing_paise ?? 0;
        return {
          coupon: toCoupon(one),
          works: missing === 0,
          saving_paise: missing === 0 ? savingOn(one.coupon, context.itemTotalPaise) : 0,
          missing_paise: missing
        };
      })
      .toSorted((a, b) => b.saving_paise - a.saving_paise || a.missing_paise - b.missing_paise);
  },
  async check(code, context): Promise<CouponCheck> {
    if (code === 'TOOMANY99') throw new ApiError('COUPON_TOO_MANY_TRIES', { retryAfter: 600 });
    if (code === 'SERVER500') throw new ApiError('SERVER_ERROR');
    const one = COUPONS.find(({ coupon }) => coupon.code === code);
    const problem = problemOf(one, context);
    return {
      code,
      works: problem === null,
      saving_paise: one && !problem ? savingOn(one.coupon, context.itemTotalPaise) : 0,
      problem,
      coupon: one ? toCoupon(one) : null
    };
  }
};
