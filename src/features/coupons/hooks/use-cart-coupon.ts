'use client';

import { toast } from '@kiranamart/ui-web';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { ApiError } from '@/lib/api/errors';
import { failedText, refusedText } from '@/lib/coupons/problem-text';
import { rupees } from '@/lib/shop/money';
import { useApplyCoupon } from '../api/use-apply-coupon';
import { useRemoveCoupon } from '../api/use-remove-coupon';

/** Why a code was refused. `blocked`: no more typed codes for now, the list still works. */
export interface Refusal {
  text: string;
  blocked: boolean;
}

/**
 * Uses a coupon and takes it off again. What the cart shows after that comes from the server: the page
 * is loaded again, and until it is there `changing` says for which code.
 */
export function useCartCoupon(beforeReload: () => Promise<void>) {
  const router = useRouter();
  const apply = useApplyCoupon();
  const remove = useRemoveCoupon();
  const [changing, setChanging] = useState<string | null>(null);
  const [reloading, startReload] = useTransition();

  async function reload() {
    await beforeReload();
    startReload(() => router.refresh());
  }

  /** Null = it is used. */
  async function applyCode(code: string): Promise<Refusal | null> {
    try {
      const answer = await apply.mutateAsync(code);
      if (answer.problem) {
        return { text: refusedText(answer.code, answer.problem), blocked: false };
      }
      setChanging(answer.code);
      toast.success(`${answer.code} is used. You save ${rupees(answer.savingPaise)}.`);
      await reload();
      return null;
    } catch (error) {
      const known = error instanceof ApiError ? error : {};
      return {
        text: failedText(known),
        blocked: 'code' in known && known.code === 'COUPON_TOO_MANY_TRIES'
      };
    }
  }

  async function takeOff(code: string) {
    try {
      await remove.mutateAsync();
    } catch {
      toast.error(`${code} could not be removed. Look at your connection and try again.`);
      return;
    }
    setChanging(null);
    toast(`${code} is removed.`, {
      action: {
        label: 'Undo',
        onClick: () =>
          void applyCode(code).then((refusal) => {
            if (refusal) toast.error(refusal.text);
          })
      }
    });
    await reload();
  }

  return {
    applyCode,
    takeOff,
    /** The code that is being used right now, until the page shows it. */
    changing: reloading ? changing : null,
    /** All buttons are locked while one coupon is checked or taken off. */
    busyWith: apply.isPending ? apply.variables : null,
    busy: apply.isPending || remove.isPending || reloading
  };
}
