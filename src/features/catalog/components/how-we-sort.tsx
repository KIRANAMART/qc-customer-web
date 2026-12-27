'use client';

import { useState } from 'react';
import { SortRulesSheet } from './sort-rules-sheet';

/**
 * What decides the order. The rule itself is ShopSort in qc-backend: change this text together with
 * it ("sold most in your area" comes in with KAN-592).
 */
export function HowWeSortSheet(sheet: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <SortRulesSheet
      {...sheet}
      title='How we sort products'
      order='Recommended'
      rules={[
        'What you can order now before what is out of stock',
        'Faster delivery to you',
        'Newest'
      ]}
    />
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
