import { Skeleton } from '@kiranamart/ui-web';
import { AmountLine } from './amount-line';

/** Old amounts are not shown as if they were right. */
export function BillLoading() {
  return (
    <dl aria-hidden className='flex flex-col gap-2.5 text-sm'>
      {['Item total', 'Delivery fee', 'Handling fee', 'To pay'].map((name) => (
        <AmountLine
          key={name}
          name={name}
          className={name === 'To pay' ? 'border-t pt-2.5 font-bold' : undefined}
        >
          <Skeleton className='my-1 h-3 w-14' />
        </AmountLine>
      ))}
    </dl>
  );
}
