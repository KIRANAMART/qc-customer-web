'use client';

import { Button } from '@kiranamart/ui-web';
import { useState } from 'react';
import { ResponsiveSheet, SheetHeading } from '@/components/responsive-sheet';

/**
 * What decides the order. The rule itself is ShopSort in qc-backend: change this text together with
 * it ("sold most in your area" comes in with KAN-592).
 */
export function HowWeSortSheet({
  open,
  onOpenChange
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <ResponsiveSheet open={open} onOpenChange={onOpenChange} className='sm:max-w-[480px]'>
      <SheetHeading>How we sort products</SheetHeading>
      <p>
        <strong>Recommended</strong> puts products in this order, the most important first:
      </p>
      <ol className='list-decimal space-y-1 pl-5'>
        <li>What you can order now before what is out of stock</li>
        <li>Faster delivery to you</li>
        <li>Newest</li>
      </ol>
      <p className='text-muted-foreground text-sm'>
        Nobody can pay for a better place. When a product has more than one seller, we show the
        fastest one first, then the cheapest.
      </p>
      <Button type='button' className='h-11 w-full' onClick={() => onOpenChange(false)}>
        OK
      </Button>
    </ResponsiveSheet>
  );
}

/** The link in the footer. */
export function HowWeSortButton({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type='button' className={className} onClick={() => setOpen(true)}>
        How we sort products
      </button>
      <HowWeSortSheet open={open} onOpenChange={setOpen} />
    </>
  );
}
