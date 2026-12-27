'use client';

import { Button, SheetClose, SheetTitle } from '@kiranamart/ui-web';
import { useState, type ReactNode } from 'react';
import { Icons } from '@/components/icons';
import {
  NO_FILTERS,
  toggleChoice,
  type ChoiceFilter,
  type ShopFilters
} from '@/lib/shop/list-query';
import { priceStepText } from '@/lib/shop/money';
import type { FilterMenu } from '@/lib/shop/types';
import { useFilterCount } from '../api/use-filter-count';
import { ChoiceSearch, type Choice } from './choice-search';
import { FilterRow } from './filter-row';

const MOST_USED = 5;

type View = 'all' | 'brand' | 'country';
const TITLES: Record<View, string> = {
  all: 'Filter',
  brand: 'Brand',
  country: 'Country of origin'
};

/** Nothing changes behind the sheet until "Show products"; the numbers follow every tick. */
export function FilterForm({
  api,
  applied,
  menu: firstMenu,
  total: firstTotal,
  onApply
}: {
  api: string;
  applied: ShopFilters;
  menu: FilterMenu;
  total: number;
  onApply: (filters: ShopFilters) => void;
}) {
  const [filters, setFilters] = useState(applied);
  const [view, setView] = useState<View>('all');
  const { data, counting, isError } = useFilterCount(api, filters);
  const menu = data?.filters ?? firstMenu;
  const total = data?.total ?? firstTotal;

  const toggle = (filter: ChoiceFilter) => (value: string) =>
    setFilters((old) => toggleChoice(old, filter, value));
  const rows = (filter: ChoiceFilter, choices: Choice[]) =>
    choices.map(({ value, label, count }) => (
      <FilterRow
        key={value}
        label={label}
        count={count}
        checked={filters[filter].includes(value)}
        onChange={() => toggle(filter)(value)}
      />
    ));
  // Ticked brands stay in sight, also when others are bigger.
  const shortBrands = menu.brand.filter(
    ({ value }, i) => i < MOST_USED || filters.brand.includes(value)
  );

  return (
    <div className='flex h-full min-h-0 flex-col'>
      <div className='flex min-h-14 items-center gap-1 px-4 pt-2'>
        {view !== 'all' && (
          <Button
            type='button'
            variant='ghost'
            size='icon-lg'
            className='-ml-2'
            aria-label='Back to filters'
            onClick={() => setView('all')}
          >
            <Icons.back />
          </Button>
        )}
        <SheetTitle className='flex-1 text-lg font-bold'>{TITLES[view]}</SheetTitle>
        <SheetClose
          render={
            <Button
              type='button'
              variant='ghost'
              size='icon-lg'
              className='-mr-2'
              aria-label='Close'
            />
          }
        >
          <Icons.close />
        </SheetClose>
      </div>

      <div className='min-h-0 flex-1 overflow-y-auto px-4 pb-4'>
        {view === 'brand' && (
          <ChoiceSearch
            placeholder='Search a brand'
            choices={menu.brand}
            chosen={filters.brand}
            onToggle={toggle('brand')}
          />
        )}
        {view === 'country' && (
          <ChoiceSearch
            placeholder='Search a country'
            choices={menu.country}
            chosen={filters.country}
            onToggle={toggle('country')}
            note='Imported products show the country and the importer on their page.'
          />
        )}
        {view === 'all' && (
          <>
            {(menu.offer !== null || menu.our_store !== null) && (
              <Group title='Quick filters'>
                {menu.offer !== null && (
                  <FilterRow
                    label='On offer'
                    count={menu.offer}
                    checked={filters.offer}
                    onChange={() => setFilters((old) => ({ ...old, offer: !old.offer }))}
                  />
                )}
                {menu.our_store !== null && (
                  <FilterRow
                    label='Delivered from our store'
                    count={menu.our_store}
                    checked={filters.ourStore}
                    onChange={() => setFilters((old) => ({ ...old, ourStore: !old.ourStore }))}
                  />
                )}
              </Group>
            )}
            {menu.category && menu.category.length > 0 && (
              <Group title='Category'>{rows('category', menu.category)}</Group>
            )}
            {menu.food_type.length > 0 && (
              <Group title='Food type'>{rows('foodType', menu.food_type)}</Group>
            )}
            {menu.brand.length > 0 && (
              <Group title='Brand'>
                {rows('brand', shortBrands)}
                {menu.brand.length > shortBrands.length && (
                  <Button
                    type='button'
                    variant='link'
                    className='h-11 self-start px-0'
                    onClick={() => setView('brand')}
                  >
                    All {menu.brand.length} brands
                  </Button>
                )}
              </Group>
            )}
            {menu.price.length > 0 && (
              <Group title='Price'>
                {rows(
                  'price',
                  menu.price.map((step) => ({ ...step, label: priceStepText(step.value) }))
                )}
              </Group>
            )}
            {menu.country.length > 0 && (
              <button
                type='button'
                className='focus-visible:ring-ring/50 flex min-h-12 w-full items-center justify-between rounded border-t font-bold outline-none focus-visible:ring-3'
                onClick={() => setView('country')}
              >
                Country of origin
                {filters.country.length > 0 && ` (${filters.country.length})`}
                <Icons.next className='size-4' />
              </button>
            )}
          </>
        )}
      </div>

      <div className='grid grid-cols-[1fr_1.6fr] gap-2.5 border-t p-4'>
        <Button
          type='button'
          variant='outline'
          className='h-11'
          onClick={() => setFilters(NO_FILTERS)}
        >
          Clear all
        </Button>
        <Button
          type='button'
          className='h-11'
          aria-busy={counting}
          onClick={() => onApply(filters)}
        >
          {/* The number only when it is the one of these ticks. */}
          {counting || isError
            ? 'Show products'
            : `Show ${total} ${total === 1 ? 'product' : 'products'}`}
        </Button>
      </div>
    </div>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className='flex flex-col border-t py-2.5 first:border-t-0'>
      <legend className='float-left w-full pb-1 font-bold'>{title}</legend>
      {children}
    </fieldset>
  );
}
