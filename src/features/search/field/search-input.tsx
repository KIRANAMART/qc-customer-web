'use client';

import { Button, Input } from '@kiranamart/ui-web';
import type { ComponentProps, RefObject } from 'react';
import { Icons } from '@/components/icons';
import { MAX_LETTERS } from '@/lib/search/words';
import { listId, optionId, type SearchField } from '../hooks/use-search-field';

export const PLACEHOLDER = 'Search for atta, milk, eggs';

/** The field with the magnifier and "Clear". Its text is 16 px, else an iPhone zooms into the page. */
export function SearchInput({
  field,
  open,
  inputRef,
  onKeyDown,
  onChange,
  ...props
}: Omit<ComponentProps<typeof Input>, 'value' | 'onChange'> & {
  field: SearchField;
  /** Is the panel open. */
  open: boolean;
  inputRef: RefObject<HTMLInputElement | null>;
  /** After a change. */
  onChange?: () => void;
}) {
  const { panel, active } = field;
  const list = open && panel.kind === 'list' ? panel.options : null;
  const change = (text: string) => {
    field.type(text);
    onChange?.();
  };
  return (
    <div className='relative'>
      <Icons.search className='text-muted-foreground pointer-events-none absolute top-1/2 left-3 -translate-y-1/2' />
      <Input
        {...props}
        ref={inputRef}
        type='text'
        role='combobox'
        aria-label='Search products'
        aria-autocomplete='list'
        aria-expanded={list !== null}
        aria-controls={list ? listId(field.id) : undefined}
        aria-activedescendant={
          list && active ? optionId(field.id, list.indexOf(active)) : undefined
        }
        autoComplete='off'
        autoCapitalize='none'
        spellCheck={false}
        enterKeyHint='search'
        maxLength={MAX_LETTERS}
        placeholder={PLACEHOLDER}
        value={field.shown}
        className='h-11 pr-11 pl-10 text-base md:text-base'
        onChange={(event) => change(event.target.value)}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          field.onKeyDown(event);
        }}
      />
      {field.shown !== '' && (
        <Button
          type='button'
          variant='ghost'
          size='icon-lg'
          aria-label='Clear search'
          className='absolute top-0 right-0 size-11'
          onClick={() => {
            change('');
            inputRef.current?.focus();
          }}
        >
          <Icons.close className='size-4' />
        </Button>
      )}
    </div>
  );
}
