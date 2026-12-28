// What a coupon gives and asks for, made from its fields, so it is always true (KAN-447).
import { rupees } from '@/lib/shop/money';
import { endText } from './dates';
import type { ShopCoupon } from './types';

const list = new Intl.ListFormat('en-GB', { type: 'conjunction' });
const whole = new Intl.NumberFormat('en-IN');

/** "₹50 off", "20% off, up to ₹100" */
export function discountText(coupon: ShopCoupon): string {
  if (coupon.type === 'flat') return `${rupees(coupon.amount_paise ?? 0)} off`;
  const upTo = coupon.max_discount_paise;
  return `${coupon.percent}% off${upTo === null ? '' : `, up to ${rupees(upTo)}`}`;
}

/** "On orders from ₹199. Until 5 January." */
export function whenText(coupon: ShopCoupon, now?: number): string {
  const from = coupon.min_order_paise;
  return `${from > 0 ? `On orders from ${rupees(from)}` : 'On every order'}. Until ${endText(coupon.ends_at, now)}.`;
}

export const timesText = (limit: number) => (limit === 1 ? 'once' : `${whole.format(limit)} times`);

const capital = (text: string) => text[0]!.toUpperCase() + text.slice(1);

export function conditions(coupon: ShopCoupon): string[] {
  const { per_customer_limit: limit, city_names: cities, only_some_areas: someAreas } = coupon;
  return [
    ...(limit === null ? [] : [capital(`${timesText(limit)} for each customer`)]),
    cities === null
      ? 'In all our cities'
      : `For ${someAreas ? 'some areas of' : 'addresses in'} ${list.format(cities)}`,
    'Lowers the item total, not the fees',
    'One coupon for each order'
  ];
}
