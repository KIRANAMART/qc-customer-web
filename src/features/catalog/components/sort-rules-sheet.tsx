'use client';

import { Button } from '@kiranamart/ui-web';
import { ResponsiveSheet, SheetHeading } from '@/components/responsive-sheet';

/** Explains the first order of a list, as the law asks for. */
export function SortRulesSheet({
  open,
  onOpenChange,
  title,
  order,
  rules
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** Name of the order in the sort list. */
  order: string;
  /** The most important first. */
  rules: string[];
}) {
  return (
    <ResponsiveSheet open={open} onOpenChange={onOpenChange} className='sm:max-w-[480px]'>
      <SheetHeading>{title}</SheetHeading>
      <p>
        <strong>{order}</strong> puts products in this order, the most important first:
      </p>
      <ol className='list-decimal space-y-1 pl-5'>
        {rules.map((rule) => (
          <li key={rule}>{rule}</li>
        ))}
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
