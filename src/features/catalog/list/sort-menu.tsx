'use client';

import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  cn
} from '@kiranamart/ui-web';
import { useState } from 'react';
import { Icons } from '@/components/icons';
import { ResponsiveSheet, SheetHeading } from '@/components/responsive-sheet';
import { SHOP_SORTS, type ShopSort } from '@/lib/shop/list-query';
import { HowWeSortSheet } from '../components/how-we-sort';
import { HowWeSortResultsSheet } from '../components/how-we-sort-results';
import { TOOL, TOOL_ON } from './tool-look';

const SEARCH_SORTS = SHOP_SORTS.map((entry) =>
  entry.value === 'recommended' ? { ...entry, label: 'Best match' } : entry
);

/** Sheet on the phone, menu on the desktop. A chosen order applies at once. */
export function SortMenu({
  sort,
  onSort,
  search = false
}: {
  sort: ShopSort;
  onSort: (sort: ShopSort) => void;
  search?: boolean;
}) {
  const sorts = search ? SEARCH_SORTS : SHOP_SORTS;
  const HowWeSort = search ? HowWeSortResultsSheet : HowWeSortSheet;
  const explain = search ? 'How we sort results' : 'How we sort products';
  const [open, setOpen] = useState(false);
  const [explaining, setExplaining] = useState(false);
  const label = sorts.find((s) => s.value === sort)?.label;
  const look = cn(TOOL, sort !== 'recommended' && TOOL_ON);
  const choose = (next: ShopSort) => {
    setOpen(false);
    if (next !== sort) onSort(next);
  };

  return (
    <>
      <Button
        type='button'
        variant='outline'
        className={cn(look, 'sm:hidden')}
        aria-haspopup='dialog'
        onClick={() => setOpen(true)}
      >
        Sort
        <span className='sr-only'>: {label}</span>
        <Icons.down />
      </Button>
      <ResponsiveSheet open={open} onOpenChange={setOpen}>
        <SheetHeading>Sort by</SheetHeading>
        <fieldset className='divide-y border-t'>
          <legend className='sr-only'>Order</legend>
          {sorts.map(({ value, label: text }) => (
            <label key={value} className='flex min-h-12 items-center gap-3'>
              <input
                type='radio'
                name='sort'
                className='accent-primary size-5'
                checked={value === sort}
                onChange={() => choose(value)}
              />
              {text}
            </label>
          ))}
        </fieldset>
        <Button
          type='button'
          variant='link'
          className='h-11 self-start px-0'
          onClick={() => {
            setOpen(false);
            setExplaining(true);
          }}
        >
          {explain}
        </Button>
      </ResponsiveSheet>

      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button type='button' variant='outline' className={cn(look, 'max-sm:hidden')}>
              Sort: {label}
              <Icons.down />
            </Button>
          }
        />
        <DropdownMenuContent align='end' className='w-60'>
          <DropdownMenuRadioGroup value={sort} onValueChange={(next: ShopSort) => choose(next)}>
            {sorts.map(({ value, label: text }) => (
              <DropdownMenuRadioItem key={value} value={value} closeOnClick className='min-h-10'>
                {text}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem className='min-h-10' onClick={() => setExplaining(true)}>
            {explain}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <HowWeSort open={explaining} onOpenChange={setExplaining} />
    </>
  );
}
