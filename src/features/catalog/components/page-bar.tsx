'use client';

import { SearchIconButton } from '@/features/search/field/search-icon-button';
import { BackLink } from '../navigation/back-link';
import { PlaceButton } from './place-button';

/**
 * Top bar of category and product pages on the phone. The layout hides the header and footer of the
 * site while a page has this (data-page-bar).
 */
export function PageBar({ title, parent }: { title: string; parent: string }) {
  return (
    <div
      data-page-bar
      className='bg-background sticky top-0 z-10 flex items-center border-b py-1.5 pr-1 pl-1 sm:hidden'
    >
      <BackLink parent={parent} />
      <div className='min-w-0 flex-1'>
        <p className='truncate leading-tight font-bold'>{title}</p>
        <PlaceButton className='min-h-6 text-xs' />
      </div>
      <SearchIconButton />
    </div>
  );
}
