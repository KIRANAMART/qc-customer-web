'use client';

import { Button, cn } from '@kiranamart/ui-web';
import { useState } from 'react';
import { FormAlert } from '@/components/form-alert';
import type { PriceNotice as Notice } from '@/lib/cart/types';
import { rupees } from '@/lib/shop/money';
import { BeforeAndNow } from './before-and-now';
import { PriceNoticeRow } from './price-notice-row';

/** More rows than this: the lower prices wait behind a button. */
const ALL_VISIBLE = 3;

/**
 * What changed since the customer saw the cart last (PRC-W4.3), above the items. Higher prices are
 * always visible and need a yes; only lower ones are good news and need nothing.
 */
export function PriceNotice({
  notice,
  again,
  busy,
  locked,
  failed,
  onYes,
  onRemove
}: {
  notice: Notice;
  /** The prices changed once more while the customer said yes. */
  again: boolean;
  /** The yes is being saved. */
  busy: boolean;
  locked: boolean;
  failed: boolean;
  onYes: () => void;
  onRemove: (lineId: string) => void;
}) {
  const [showLower, setShowLower] = useState(false);
  const { needsYes, rows } = notice;
  const lower = rows.filter((row) => !row.higher).length;
  const hideLower = rows.length > ALL_VISIBLE && lower > 0 && !showLower;
  return (
    <section
      role={needsYes ? 'alert' : 'status'}
      aria-label='Changed prices'
      className={cn(
        'flex flex-col gap-2.5 rounded-xl border p-3.5',
        needsYes ? 'border-warning bg-warning/15' : 'border-primary/40 bg-primary/10'
      )}
    >
      <div className='flex flex-col gap-0.5'>
        <h2 className={cn('font-bold', !needsYes && 'text-primary')}>
          {again ? 'The price changed again' : notice.title}
        </h2>
        <p className='text-sm'>
          {again ? 'While you answered. Please look once more.' : notice.text}
        </p>
      </div>
      <ul className='divide-y border-y'>
        {rows
          .filter((row) => row.higher || !hideLower)
          .map((row) => (
            <PriceNoticeRow key={row.key} row={row} locked={locked} onRemove={onRemove} />
          ))}
      </ul>
      {hideLower && (
        <button
          type='button'
          className='focus-visible:ring-ring/50 -my-1 min-h-11 self-start rounded text-sm font-semibold underline outline-none focus-visible:ring-3'
          onClick={() => setShowLower(true)}
        >
          Show {lower} lower {lower === 1 ? 'price' : 'prices'}
        </button>
      )}
      <p className='flex justify-between gap-3 text-sm'>
        <span>To pay</span>
        <BeforeAndNow before={rupees(notice.toPayBeforePaise)} now={rupees(notice.toPayPaise)} />
      </p>
      {failed && (
        <FormAlert>We couldn't save your answer. Check your internet and try again.</FormAlert>
      )}
      {needsYes && (
        <Button
          type='button'
          variant='outline'
          className='h-11 font-bold md:self-start md:px-8'
          disabled={locked}
          onClick={onYes}
        >
          {busy ? 'One moment…' : notice.yesText}
        </Button>
      )}
    </section>
  );
}
