'use client';

import { Sheet, SheetContent } from '@kiranamart/ui-web';
import type { ShopFilters } from '@/lib/shop/list-query';
import type { FilterMenu } from '@/lib/shop/types';
import { FilterForm } from './filter-form';

/** Whole screen on the phone, a panel on the right on the desktop. */
export function FilterSheet({
  open,
  onOpenChange,
  ...form
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Our route that counts: "shop/categories/milk/products". */
  api: string;
  applied: ShopFilters;
  menu: FilterMenu;
  total: number;
  onApply: (filters: ShopFilters) => void;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side='right'
        showCloseButton={false}
        className='data-[side=right]:w-full data-[side=right]:sm:max-w-[380px]'
      >
        {/* Mounted while open: ticks that were not applied are forgotten. */}
        {open && <FilterForm {...form} />}
      </SheetContent>
    </Sheet>
  );
}
