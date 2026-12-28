'use client';

import type { CartCoupon } from '@/lib/coupons/types';
import { CouponCard } from './coupon-card';

interface Props {
  coupons: CartCoupon[];
  usedCode: string | null;
  busyWith: string | null;
  locked: boolean;
  onUse: (code: string) => void;
  onRemove: (code: string) => void;
}

/** What works for this cart, then what only needs a bigger one. The order is the one of the backend. */
export function CouponGroups({ coupons, ...actions }: Props) {
  return (
    <>
      <Group title='For this cart' coupons={coupons.filter(({ works }) => works)} {...actions} />
      <Group title='Not yet' coupons={coupons.filter(({ works }) => !works)} {...actions} />
    </>
  );
}

function Group({
  title,
  coupons,
  usedCode,
  busyWith,
  locked,
  onUse,
  onRemove
}: Props & { title: string }) {
  if (coupons.length === 0) return null;
  return (
    <section aria-label={title} className='flex flex-col gap-2.5'>
      <h3 className='text-muted-foreground text-sm font-semibold'>{title}</h3>
      <ul className='flex flex-col gap-2.5'>
        {coupons.map((item) => (
          <CouponCard
            key={item.coupon.code}
            item={item}
            inUse={item.works && item.coupon.code === usedCode}
            checking={item.coupon.code === busyWith}
            locked={locked}
            onUse={() => onUse(item.coupon.code)}
            onRemove={() => onRemove(item.coupon.code)}
          />
        ))}
      </ul>
    </section>
  );
}
