'use client';

import { cn } from '@kiranamart/ui-web';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useShopNavigation } from '@/features/catalog/navigation/shop-navigation';
import { useSearchField } from '../hooks/use-search-field';
import { SearchPanel } from '../panel/search-panel';
import { SearchGoProvider } from './search-go';
import { SearchInput } from './search-input';

/** Search in the header on the desktop: a real field with a panel below it (wireframe CAT-W6.1). */
export function SearchBox({ className }: { className?: string }) {
  const pathname = usePathname();
  const q = useSearchParams().get('q') ?? '';
  // The words stay in the field on their results page and are gone on every other one.
  const words = pathname === '/search' ? q : '';
  return <Field key={words} initial={words} className={className} />;
}

const isEditable = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || target.matches('input, textarea, select'));

function Field({ initial, className }: { initial: string; className?: string }) {
  const { go } = useShopNavigation();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const leave: typeof go = (href, to) => {
    setOpen(false);
    go(href, to);
  };
  const field = useSearchField({ initial, open, leave });
  const close = () => {
    setOpen(false);
    field.release();
  };

  // "/" jumps to the field.
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
      if (isEditable(event.target) || document.querySelector('[role="dialog"]')) return;
      // Not on the phone, where the field is hidden.
      if (!input.current?.checkVisibility()) return;
      event.preventDefault();
      input.current.focus();
      input.current.select();
      setOpen(true);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  return (
    // Only listens to what comes up from the field and the panel: leaving them, and Escape.
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <div
      ref={box}
      role='search'
      className={cn('relative', className)}
      onBlur={(event) => {
        // Another window came to the front: the field keeps its panel.
        if (document.activeElement === event.target) return;
        if (!box.current?.contains(event.relatedTarget)) close();
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !open) return;
        event.preventDefault();
        input.current?.focus();
        close();
      }}
    >
      <SearchInput
        field={field}
        open={open}
        inputRef={input}
        // Not on focus: who walks through the page with Tab should not get the panel every time.
        onClick={() => setOpen(true)}
        onChange={() => setOpen(true)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown') setOpen(true);
        }}
      />
      {open && (
        <>
          <div
            // Focusable, so a click between two lines does not close it.
            tabIndex={-1}
            className='bg-popover text-popover-foreground absolute inset-x-0 top-full mt-2 max-h-[calc(100dvh-6rem)] overflow-y-auto rounded-xl border px-4 py-3 shadow-lg outline-none min-w-80'
          >
            <SearchGoProvider value={leave}>
              <SearchPanel
                field={field}
                focusField={() => input.current?.focus()}
                closePanel={close}
              />
            </SearchGoProvider>
          </div>
          {createPortal(
            // Below the header (z-10), above the page.
            <div aria-hidden='true' className='bg-foreground/35 fixed inset-0 z-9' />,
            document.body
          )}
        </>
      )}
    </div>
  );
}
