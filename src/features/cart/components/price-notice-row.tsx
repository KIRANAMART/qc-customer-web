import { cn } from '@kiranamart/ui-web';
import type { PriceNoticeRow as Row } from '@/lib/cart/types';
import { rupees } from '@/lib/shop/money';
import { BeforeAndNow } from './before-and-now';
import { RemoveButton } from './remove-button';

export function PriceNoticeRow({
  row,
  locked,
  onRemove
}: {
  row: Row;
  locked: boolean;
  onRemove: (lineId: string) => void;
}) {
  const { removeLineId: lineId } = row;
  return (
    <li className='flex items-center gap-2.5 py-2.5 text-sm'>
      <span className='flex min-w-0 flex-1 flex-col gap-0.5'>
        <strong className='leading-tight font-semibold'>{row.title}</strong>
        <span className='text-muted-foreground'>{row.text}</span>
      </span>
      <span className='flex shrink-0 flex-col items-end gap-0.5'>
        <BeforeAndNow before={row.before} now={row.now} />
        <span className={cn('font-semibold', !row.higher && 'text-primary')}>
          {rupees(row.differencePaise)} {row.higher ? 'more' : 'less'}
        </span>
      </span>
      {lineId !== null && (
        <RemoveButton name={row.title} disabled={locked} onClick={() => onRemove(lineId)} />
      )}
    </li>
  );
}
