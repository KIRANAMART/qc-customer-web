// The coupon code of the cart (KAN-447). The backend keeps it with the cart from KAN-554 on; until then
// it is in a cookie that only our server reads. A code is all it holds: every page checks it again.
import type { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { isCode } from '@/lib/coupons/code';

export const CART_COUPON_COOKIE = 'qc_cust_coupon';
const DAYS_30 = 30 * 24 * 3600;

const options = { httpOnly: true, secure: true, sameSite: 'lax' as const, path: '/' };

export async function couponCodeOfCart(): Promise<string | null> {
  const code = (await cookies()).get(CART_COUPON_COOKIE)?.value;
  return code && isCode(code) ? code : null;
}

export function keepCoupon(res: NextResponse, code: string): void {
  res.cookies.set(CART_COUPON_COOKIE, code, { ...options, maxAge: DAYS_30 });
}

export function forgetCoupon(res: NextResponse): void {
  res.cookies.set(CART_COUPON_COOKIE, '', { ...options, maxAge: 0 });
}
