import Link from 'next/link';
import { Icons } from '@/components/icons';
import type { FreeDeliveryView } from '@/lib/bill/types';
import { rupees } from '@/lib/shop/money';

/** How much is missing for free delivery. A help, not a warning: no timer, no pressure. */
export function FreeDeliveryBar({ goal }: { goal: FreeDeliveryView }) {
  const { missingPaise, itemTotalPaise, fromPaise, smallCartMissingPaise } = goal;
  if (missingPaise === 0) {
    return (
      <p
        role='status'
        className='border-primary/40 bg-primary/10 text-primary flex items-center gap-2.5 rounded-xl border px-3.5 py-3 text-sm font-semibold'
      >
        <Icons.done />
        Delivery is free for this cart
      </p>
    );
  }
  const text = `Add ${rupees(missingPaise)} more for free delivery`;
  return (
    <section
      aria-label='Free delivery'
      className='bg-muted/60 flex flex-col gap-2 rounded-xl border px-3.5 py-3'
    >
      <div className='flex items-center justify-between gap-3 text-sm'>
        <strong>{text}</strong>
        <Link
          href='/'
          className='text-primary focus-visible:ring-ring/50 -my-2.5 flex min-h-11 shrink-0 items-center rounded font-bold outline-none focus-visible:ring-3'
        >
          Add items
        </Link>
      </div>
      <progress
        aria-label='Free delivery'
        aria-valuetext={text}
        value={itemTotalPaise}
        max={fromPaise}
        className='[&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-border [&::-webkit-progress-value]:bg-primary bg-border h-1.5 w-full appearance-none overflow-hidden rounded-full border-0'
      />
      {smallCartMissingPaise !== null && (
        <p className='text-muted-foreground text-sm'>
          With {rupees(smallCartMissingPaise)} more the small cart fee goes away.
        </p>
      )}
    </section>
  );
}
