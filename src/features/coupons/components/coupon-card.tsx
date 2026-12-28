'use client';

import { Button, cn } from '@kiranamart/ui-web';
import { useId, useState } from 'react';
import { Icons } from '@/components/icons';
import { conditions, discountText, whenText } from '@/lib/coupons/coupon-text';
import type { CartCoupon } from '@/lib/coupons/types';
import { rupees } from '@/lib/shop/money';
import { CouponCode } from './coupon-code';

/** One coupon of the sheet: what it gives, what it asks for, and Use, Remove or what is missing. */
export function CouponCard({
  item: { coupon, works, saving_paise: saving, missing_paise: missing },
  inUse,
  checking,
  locked,
  onUse,
  onRemove
}: {
  item: CartCoupon;
  inUse: boolean;
  /** This one is being checked. */
  checking: boolean;
  /** Any coupon is being checked. */
  locked: boolean;
  onUse: () => void;
  onRemove: () => void;
}) {
  const { code } = coupon;
  return (
    <li
      className={cn(
        'flex flex-col gap-1 rounded-xl border px-3 pt-3 pb-1',
        inUse && 'border-primary/40 bg-primary/10',
        !works && 'bg-muted/50'
      )}
    >
      <div className='flex items-center gap-3'>
        <div className='flex min-w-0 flex-1 flex-col gap-1'>
          <CouponCode code={code} quiet={!works} />
          <strong className='leading-tight'>{discountText(coupon)}</strong>
          {works ? (
            <span className='text-primary text-sm font-semibold'>
              {inUse ? 'In use, you' : 'You'} save {rupees(saving)}
            </span>
          ) : (
            <span className='text-sm font-semibold'>Add {rupees(missing)} more to use it</span>
          )}
        </div>
        {inUse ? (
          <Button
            type='button'
            variant='outline'
            className='h-11 px-4 font-bold'
            aria-label={`Remove ${code}`}
            disabled={locked}
            onClick={onRemove}
          >
            Remove
          </Button>
        ) : (
          works && (
            <Button
              type='button'
              className='h-11 px-4 font-bold'
              aria-label={checking ? `Checking ${code}` : `Use ${code}`}
              disabled={locked}
              onClick={onUse}
            >
              {checking ? 'One moment…' : 'Use'}
            </Button>
          )
        )}
      </div>
      <p className='text-muted-foreground text-sm' suppressHydrationWarning>
        {whenText(coupon)}
      </p>
      <Conditions code={code} lines={conditions(coupon)} />
    </li>
  );
}

function Conditions({ code, lines }: { code: string; lines: string[] }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <>
      <button
        type='button'
        aria-expanded={open}
        aria-controls={id}
        className='text-muted-foreground focus-visible:ring-ring/50 flex min-h-11 items-center gap-1 self-start rounded text-sm underline outline-none focus-visible:ring-3 sm:min-h-9'
        onClick={() => setOpen((now) => !now)}
      >
        Conditions <span className='sr-only'>of {code}</span>
        <Icons.down className={cn('size-3.5 transition-transform', open && 'rotate-180')} />
      </button>
      <ul id={id} hidden={!open} className='text-muted-foreground list-disc pb-2 pl-5 text-sm'>
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </>
  );
}
