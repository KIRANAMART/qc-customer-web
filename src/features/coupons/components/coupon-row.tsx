'use client';

import { Button, cn, Skeleton } from '@kiranamart/ui-web';
import type { ReactNode } from 'react';
import { Icons } from '@/components/icons';
import { discountText } from '@/lib/coupons/coupon-text';
import type { CouponInCart } from '@/lib/coupons/types';
import { rupees } from '@/lib/shop/money';

const BOX = 'flex min-h-16 w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-left';

function countText(works: number | undefined): string {
  if (!works) return 'Have a code? Type it here';
  return works === 1 ? '1 coupon works for this cart' : `${works} coupons work for this cart`;
}

/** The coupon in the cart (PRC-W3.4): none, on its way, used, or waiting for a bigger cart. */
export function CouponRow({
  coupon,
  changing,
  works,
  loading,
  busy,
  onOpen,
  onRemove,
  onRetry
}: {
  coupon: CouponInCart;
  /** The code that is being used right now. */
  changing: string | null;
  /** How many coupons work for this cart; unknown when the list could not be loaded. */
  works: number | undefined;
  loading: boolean;
  busy: boolean;
  onOpen: () => void;
  onRemove: (code: string) => void;
  onRetry: () => void;
}) {
  if (changing !== null) {
    return (
      <div role='status' className={BOX}>
        <Icons.coupon className='text-muted-foreground' />
        <Text title={`Using ${changing}…`}>The bill follows in a moment</Text>
      </div>
    );
  }
  if (coupon.kind === 'none' || coupon.kind === 'taken_off') {
    if (loading) {
      return (
        <div role='status' aria-label='Loading coupons' className={cn(BOX, 'flex-col items-start')}>
          <Skeleton className='h-4 w-36' />
          <Skeleton className='h-3 w-48' />
        </div>
      );
    }
    return (
      <button
        type='button'
        aria-haspopup='dialog'
        className={cn(
          BOX,
          'hover:bg-muted focus-visible:ring-ring/50 outline-none focus-visible:ring-3'
        )}
        onClick={onOpen}
      >
        <Icons.coupon className='text-primary' />
        <Text title='Use a coupon'>{countText(works)}</Text>
        <Icons.next className='text-muted-foreground' />
      </button>
    );
  }

  const { code } = coupon;
  return (
    <div className='flex flex-col items-start gap-1'>
      <div
        className={cn(
          BOX,
          coupon.kind === 'used'
            ? 'border-primary/40 bg-primary/10'
            : 'border-warning bg-warning/15'
        )}
      >
        <Icons.coupon className={cn(coupon.kind === 'used' && 'text-primary')} />
        {coupon.kind === 'used' && (
          <Text title={`You save ${rupees(coupon.savingPaise)} with ${code}`}>
            {coupon.coupon ? discountText(coupon.coupon) : 'It is on your bill.'}
          </Text>
        )}
        {coupon.kind === 'waiting' && (
          <Text title={`Add ${rupees(coupon.missingPaise)} more to use ${code}`}>
            {coupon.coupon ? `${discountText(coupon.coupon)} from` : 'It works from'}{' '}
            {rupees(coupon.minOrderPaise)}. It comes back by itself.
          </Text>
        )}
        {coupon.kind === 'unknown' && (
          <Text title={`We couldn't check ${code}`}>
            It stays in your cart.{' '}
            <button type='button' className='underline' disabled={busy} onClick={onRetry}>
              Try again
            </button>
          </Text>
        )}
        <button
          type='button'
          aria-label={`Remove ${code}`}
          className='focus-visible:ring-ring/50 min-h-11 rounded px-1 text-sm font-semibold underline outline-none focus-visible:ring-3 disabled:opacity-50'
          disabled={busy}
          onClick={() => onRemove(code)}
        >
          Remove
        </button>
      </div>
      <Button
        type='button'
        variant='link'
        className='h-11 px-0'
        aria-haspopup='dialog'
        disabled={busy}
        onClick={onOpen}
      >
        Change coupon
      </Button>
    </div>
  );
}

const Text = ({ title, children }: { title: string; children: ReactNode }) => (
  <span className='flex min-w-0 flex-1 flex-col gap-0.5'>
    <strong className='leading-snug break-words'>{title}</strong>
    <span className='text-muted-foreground text-sm'>{children}</span>
  </span>
);
