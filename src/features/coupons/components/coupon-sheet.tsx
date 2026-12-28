'use client';

import { Button, Skeleton } from '@kiranamart/ui-web';
import { useState } from 'react';
import { FormAlert } from '@/components/form-alert';
import { ResponsiveSheet, SheetHeading } from '@/components/responsive-sheet';
import { useCustomer } from '@/features/auth/components/customer-provider';
import type { CartCoupon, CouponInCart } from '@/lib/coupons/types';
import type { useCouponList } from '../api/use-coupon-list';
import type { Refusal, useCartCoupon } from '../hooks/use-cart-coupon';
import { CodeField } from './code-field';
import { CouponGroups } from './coupon-groups';

interface Props {
  coupon: CouponInCart;
  list: ReturnType<typeof useCouponList>;
  cart: ReturnType<typeof useCartCoupon>;
}

/** PRC-W3.4 the code field first, then what works for this cart, then what needs a bigger one. */
export function CouponSheet({
  open,
  onClose,
  ...content
}: Props & { open: boolean; onClose: () => void }) {
  return (
    <ResponsiveSheet open={open} onOpenChange={(next) => !next && onClose()}>
      <SheetHeading>Coupons</SheetHeading>
      <Content {...content} />
    </ResponsiveSheet>
  );
}

/** A coupon that was used by its code is not in the list, but has to be there to take it off. */
function withUsed(coupons: CartCoupon[], used: CouponInCart): CartCoupon[] {
  if (
    used.kind !== 'used' ||
    !used.coupon ||
    coupons.some(({ coupon }) => coupon.code === used.code)
  ) {
    return coupons;
  }
  const { coupon, savingPaise: saving_paise } = used;
  return [{ coupon, saving_paise, works: true, missing_paise: 0 }, ...coupons];
}

function Content({ coupon, list, cart }: Props) {
  const guest = useCustomer() === null;
  const [refusal, setRefusal] = useState<Refusal | null>(null);
  const [typedCode, setTypedCode] = useState<string | null>(null);
  const coupons = list.data && withUsed(list.data, coupon);

  async function applyCode(code: string, typed: boolean) {
    setRefusal(null);
    setTypedCode(typed ? code : null);
    setRefusal(await cart.applyCode(code));
  }

  const hint =
    coupons?.length === 0
      ? 'No coupons in the list right now. If you have a code, type it here.'
      : guest
        ? 'After login we check if you have used a coupon before.'
        : null;
  return (
    <>
      <CodeField
        error={refusal?.text ?? null}
        hint={hint}
        checking={cart.busyWith !== null && cart.busyWith === typedCode}
        locked={cart.busy}
        blocked={refusal?.blocked ?? false}
        onUse={(code) => void applyCode(code, true)}
        onType={() => setRefusal(null)}
      />
      {coupons ? (
        <CouponGroups
          coupons={coupons}
          usedCode={coupon.kind === 'used' ? coupon.code : null}
          busyWith={typedCode === null ? cart.busyWith : null}
          locked={cart.busy}
          onUse={(code) => void applyCode(code, false)}
          onRemove={(code) => void cart.takeOff(code)}
        />
      ) : list.isError ? (
        <FormAlert className='flex items-center justify-between gap-3'>
          <span>The coupons could not be loaded.</span>
          <Button
            type='button'
            variant='outline'
            className='text-foreground h-11'
            onClick={() => void list.refetch()}
          >
            Try again
          </Button>
        </FormAlert>
      ) : (
        <div role='status' aria-label='Loading coupons' className='flex flex-col gap-2.5'>
          {[1, 2, 3].map((n) => (
            <Skeleton key={n} className='h-32 rounded-xl' />
          ))}
        </div>
      )}
    </>
  );
}
