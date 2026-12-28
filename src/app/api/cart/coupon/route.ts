// POST /api/cart/coupon {code} -> uses it for this cart, or says why not (then the cart stays as it was).
// DELETE takes it off.
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { actionRoute, jsonRoute } from '@/lib/api/json-route';
import { couponContext } from '@/lib/cart/coupon-context';
import { forgetCoupon, keepCoupon } from '@/lib/cart/coupon-cookie';
import { getCoupons } from '@/lib/coupons/adapters';
import { cleanCode, isCode } from '@/lib/coupons/code';
import type { CouponProblem, UseCouponAnswer } from '@/lib/coupons/types';

const UNKNOWN: CouponProblem = {
  code: 'COUPON_NOT_FOUND',
  starts_at: null,
  ends_at: null,
  limit: null,
  min_order_paise: null,
  missing_paise: null
};

const answer = (body: UseCouponAnswer) => NextResponse.json(body);

export const POST = jsonRoute(z.object({ code: z.string().max(100) }), async (body) => {
  const code = cleanCode(body.code);
  if (!isCode(code)) return answer({ code, savingPaise: 0, problem: UNKNOWN });
  const check = await getCoupons().check(code, await couponContext());
  const res = answer({ code, savingPaise: check.saving_paise, problem: check.problem });
  if (check.works) keepCoupon(res, code);
  return res;
});

export const DELETE = actionRoute(async () => {
  const res = new NextResponse(null, { status: 204 });
  forgetCoupon(res);
  return res;
});
