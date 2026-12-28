import { cn } from '@kiranamart/ui-web';
import type { ReactNode } from 'react';

/** One line of a bill: name on the left, amount on the right. */
export function AmountLine({
  name,
  note,
  className,
  children
}: {
  name: ReactNode;
  note?: string | null;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn('flex justify-between gap-3', className)}>
      <dt className='flex min-w-0 flex-col'>
        <span className='break-words'>{name}</span>
        {note && <span className='text-muted-foreground text-sm font-normal'>{note}</span>}
      </dt>
      <dd className='shrink-0 whitespace-nowrap'>{children}</dd>
    </div>
  );
}
