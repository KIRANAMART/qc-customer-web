'use client';

import { Button } from '@kiranamart/ui-web';
import { Icons } from '@/components/icons';
import { useOpenSearch } from './search-screen-provider';

/** The magnifier in the bar of category and product pages on the phone. */
export function SearchIconButton() {
  const openSearch = useOpenSearch();
  return (
    <Button
      type='button'
      variant='ghost'
      size='icon-lg'
      className='size-11 shrink-0'
      aria-label='Search products'
      aria-haspopup='dialog'
      onClick={() => openSearch()}
    >
      <Icons.search />
    </Button>
  );
}
