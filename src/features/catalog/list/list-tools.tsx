'use client';

import { Button, cn } from '@kiranamart/ui-web';
import { useState } from 'react';
import { countFilters, listUrl, type ShopFilters, type ShopListQuery } from '@/lib/shop/list-query';
import type { FilterMenu } from '@/lib/shop/types';
import { useShopNavigation } from '../navigation/shop-navigation';
import { FilterSheet } from './filter-sheet';
import { TOOL, TOOL_ON } from './tool-look';
import { SortMenu } from './sort-menu';

/** Filter and Sort above a list. The choice goes into the address, so Back and sharing work. */
export function ListTools({
  path,
  api,
  query,
  menu,
  total,
  search = false
}: {
  path: string;
  api: string;
  query: ShopListQuery;
  menu: FilterMenu;
  total: number;
  /** Results of a search: the first order is "Best match". */
  search?: boolean;
}) {
  const { go } = useShopNavigation();
  const [filtering, setFiltering] = useState(false);
  const active = countFilters(query.filters);

  const show = (change: Partial<ShopListQuery>) =>
    go(listUrl(path, { ...query, page: 1, ...change }), { kind: 'list' });
  const applyFilters = (filters: ShopFilters) => {
    setFiltering(false);
    show({ filters });
  };

  return (
    <div className='grid grid-cols-2 gap-2 sm:flex'>
      <Button
        type='button'
        variant='outline'
        className={cn(TOOL, active > 0 && TOOL_ON)}
        aria-haspopup='dialog'
        onClick={() => setFiltering(true)}
      >
        Filter{active > 0 && ` (${active})`}
      </Button>
      <SortMenu search={search} sort={query.sort} onSort={(sort) => show({ sort })} />
      <FilterSheet
        api={api}
        open={filtering}
        onOpenChange={setFiltering}
        applied={query.filters}
        menu={menu}
        total={total}
        onApply={applyFilters}
      />
    </div>
  );
}
