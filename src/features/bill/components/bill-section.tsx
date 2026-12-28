'use client';

import { useState } from 'react';
import type { BillView } from '@/lib/bill/types';
import { rupeesAndPaise } from '@/lib/shop/money';
import { Bill } from './bill';
import { BillFailed } from './bill-failed';
import { BillLoading } from './bill-loading';
import { FeesSheet } from './fees-sheet';

/** The bill in its box, with all its states (PRC-W4.2). `bill` null: it could not be worked out. */
export function BillSection({
  bill,
  loading,
  storeName,
  deliveryNote,
  onRetry
}: {
  bill: BillView | null;
  loading: boolean;
  /** Set for a visitor without a place: whose fees these are. */
  storeName?: string | null;
  deliveryNote?: string | null;
  onRetry: () => void;
}) {
  const [asking, setAsking] = useState(false);
  return (
    <section
      aria-label='Bill'
      aria-busy={loading}
      className='flex flex-col gap-2.5 rounded-xl border p-3.5'
    >
      <div className='flex items-center justify-between gap-3'>
        <h2 className='font-bold'>Bill</h2>
        {bill && (
          <button
            type='button'
            aria-haspopup='dialog'
            className='text-muted-foreground focus-visible:ring-ring/50 -my-2.5 min-h-11 rounded text-sm underline outline-none focus-visible:ring-3'
            onClick={() => setAsking(true)}
          >
            About the fees
          </button>
        )}
      </div>
      {storeName && <p className='text-muted-foreground text-sm'>Fees for {storeName}</p>}
      {loading ? (
        <BillLoading />
      ) : bill ? (
        <Bill bill={bill} deliveryNote={deliveryNote} />
      ) : (
        <BillFailed onRetry={onRetry} />
      )}
      {/* Only the amount to pay is read out after a change, not the whole bill. */}
      <p role='status' className='sr-only'>
        {!loading && bill && `To pay ${rupeesAndPaise(bill.toPayPaise)}`}
      </p>
      {bill && <FeesSheet fees={bill.fees} open={asking} onOpenChange={setAsking} />}
    </section>
  );
}
