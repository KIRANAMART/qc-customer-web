'use client';

import { Button, Sheet, SheetContent, SheetTitle } from '@kiranamart/ui-web';
import { useRef } from 'react';
import { Icons } from '@/components/icons';
import { useShopNavigation } from '@/features/catalog/navigation/shop-navigation';
import { useSearchField } from '../hooks/use-search-field';
import { SearchPanel } from '../panel/search-panel';
import { SearchGoProvider } from './search-go';
import { SearchInput } from './search-input';

interface Actions {
  /** Close it and show the page behind. */
  onBack: () => void;
  /** It closes because another page comes. */
  onLeave: () => void;
}

/** Search on the phone: a screen of its own (wireframe CAT-W6.1). `words` null = closed. */
export function SearchScreen({ words, ...actions }: Actions & { words: string | null }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <Sheet open={words !== null} onOpenChange={(open) => !open && actions.onBack()}>
      <SheetContent
        side='right'
        showCloseButton={false}
        initialFocus={input}
        className='gap-0 data-[side=right]:w-full data-[side=right]:max-w-none data-[side=right]:border-l-0 sm:hidden'
      >
        <SheetTitle className='sr-only'>Search</SheetTitle>
        {words !== null && <Content initial={words} input={input} {...actions} />}
      </SheetContent>
    </Sheet>
  );
}

function Content({
  initial,
  input,
  onBack,
  onLeave
}: Actions & { initial: string; input: React.RefObject<HTMLInputElement | null> }) {
  const { go } = useShopNavigation();
  const leave: typeof go = (href, to) => {
    onLeave();
    // In the place of this screen: Back leads to the page where the search began.
    go(href, to, { replace: true });
  };
  const field = useSearchField({ initial, open: true, leave });
  return (
    <>
      <search className='flex items-center border-b py-2 pr-4 pl-1'>
        <Button
          type='button'
          variant='ghost'
          size='icon-lg'
          className='size-11'
          aria-label='Back'
          onClick={onBack}
        >
          <Icons.back />
        </Button>
        <div className='min-w-0 flex-1'>
          <SearchInput field={field} open inputRef={input} />
        </div>
      </search>
      <div className='min-h-0 flex-1 overflow-y-auto px-4 py-3'>
        <SearchGoProvider value={leave}>
          <SearchPanel
            field={field}
            focusField={() => input.current?.focus()}
            closePanel={onBack}
          />
        </SearchGoProvider>
      </div>
    </>
  );
}
