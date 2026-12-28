import { Button } from '@kiranamart/ui-web';
import { ResponsiveSheet, SheetHeading } from '@/components/responsive-sheet';
import { aboutPrice } from '@/lib/prices/price-text';
import type { OfferPrice } from '@/lib/prices/types';

/** What each number of the price block means, with the days that were compared. */
export function AboutPrice({
  price,
  unitText,
  open,
  onOpenChange
}: {
  price: OfferPrice;
  unitText: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <ResponsiveSheet open={open} onOpenChange={onOpenChange} className='sm:max-w-[480px]'>
      <SheetHeading>About this price</SheetHeading>
      <dl className='divide-y border-t'>
        {aboutPrice(price, unitText).map(([name, meaning]) => (
          <div key={name} className='flex flex-col gap-0.5 py-2.5'>
            <dt className='font-bold'>{name}</dt>
            <dd className='text-muted-foreground text-sm'>{meaning}</dd>
          </div>
        ))}
      </dl>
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
