import { Button } from '@kiranamart/ui-web';
import type { ReactNode } from 'react';
import { ResponsiveSheet, SheetHeading } from '@/components/responsive-sheet';
import type { FeesView } from '@/lib/bill/types';
import { rupees, rupeesAndPaise } from '@/lib/shop/money';

/** "About the fees": made from the settings of the place, so it is always true. */
export function FeesSheet({
  fees,
  open,
  onOpenChange
}: {
  fees: FeesView;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { delivery, smallCart, handlingPaise } = fees;
  return (
    <ResponsiveSheet open={open} onOpenChange={onOpenChange} className='sm:max-w-[480px]'>
      <SheetHeading>About the fees</SheetHeading>
      <Fee
        name='Delivery fee'
        text='Once for each order. It depends on the item total before a coupon.'
      >
        <dl className='text-sm'>
          {delivery.map(({ itemTotal, feePaise }) => (
            <div key={itemTotal} className='flex justify-between gap-3 border-t py-2'>
              <dt>{itemTotal}</dt>
              <dd className='font-bold'>{feePaise > 0 ? rupeesAndPaise(feePaise) : 'Free'}</dd>
            </div>
          ))}
        </dl>
      </Fee>
      {smallCart && (
        <Fee
          name='Small cart fee'
          text={`${rupeesAndPaise(smallCart.feePaise)} for orders below ${rupees(smallCart.belowPaise)}.`}
        />
      )}
      {handlingPaise > 0 && (
        <Fee
          name='Handling fee'
          text={`${rupeesAndPaise(handlingPaise)} for picking and packing your order.`}
        />
      )}
      <p className='text-muted-foreground text-sm'>All fees include taxes.</p>
      <Button
        type='button'
        variant='outline'
        className='h-11 w-full'
        onClick={() => onOpenChange(false)}
      >
        Close
      </Button>
    </ResponsiveSheet>
  );
}

const Fee = ({ name, text, children }: { name: string; text: string; children?: ReactNode }) => (
  <section className='flex flex-col gap-1.5'>
    <h3 className='font-bold'>{name}</h3>
    <p className='text-muted-foreground text-sm'>{text}</p>
    {children}
  </section>
);
