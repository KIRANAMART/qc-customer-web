'use client';

import { toast } from '@kiranamart/ui-web';
import type { CartLineView } from '@/lib/cart/types';
import { useSetQuantity } from '../api/use-set-quantity';
import { useCartReload } from './cart-reload';

/** Takes an item out of the cart, with Undo. */
export function useTakeOut() {
  const { mutateAsync, isPending } = useSetQuantity();
  const { reload } = useCartReload();

  async function set(line: CartLineView, quantity: number, failed: string): Promise<boolean> {
    try {
      await mutateAsync({ lineId: line.id, quantity });
    } catch {
      toast.error(`${line.name} ${failed} Check your internet and try again.`);
      return false;
    }
    reload();
    return true;
  }

  async function takeOut(line: CartLineView): Promise<boolean> {
    if (!(await set(line, 0, 'could not be removed.'))) return false;
    toast(`${line.name} is removed.`, {
      action: {
        label: 'Undo',
        onClick: () => void set(line, line.quantity, 'could not be put back.')
      }
    });
    return true;
  }

  return { takeOut, busy: isPending };
}
