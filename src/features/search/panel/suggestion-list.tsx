'use client';

import { useEffect } from 'react';
import {
  listId,
  optionId,
  rememberOption,
  type PanelState,
  type SearchField
} from '../hooks/use-search-field';
import type { SearchOption } from './options';
import { SuggestionLine } from './suggestion-line';

/**
 * Words, one category and products while typing. The focus stays in the field: the arrow keys mark a
 * line, Enter opens it. No Add button in here, that would not work with keys and screen readers.
 */
export function SuggestionList({
  field,
  panel
}: {
  field: SearchField;
  panel: Extract<PanelState, { kind: 'list' }>;
}) {
  const { options, didYouMean } = panel;
  const { active, id, typed } = field;
  const activeId = active ? optionId(id, options.indexOf(active)) : null;
  useEffect(() => {
    if (activeId) document.getElementById(activeId)?.scrollIntoView({ block: 'nearest' });
  }, [activeId]);

  const line = (option: SearchOption) => (
    <SuggestionLine
      key={option.key}
      id={optionId(id, options.indexOf(option))}
      option={option}
      typed={didYouMean ? '' : typed}
      active={option === active}
      onChoose={() => rememberOption(option)}
    />
  );
  const products = options.filter((option) => option.kind === 'product');
  const searches = options.filter(({ kind }) => kind !== 'product' && kind !== 'all');
  const count = options.length - 1;

  return (
    <>
      <p role='status' className='sr-only'>
        {count} {count === 1 ? 'suggestion' : 'suggestions'}
      </p>
      {didYouMean && (
        <p aria-hidden='true' className='text-muted-foreground -mb-2 text-sm'>
          Did you mean
        </p>
      )}
      <div role='listbox' id={listId(id)} aria-label='Suggestions' className='flex flex-col'>
        {searches.length > 0 && (
          <div
            role='group'
            aria-label={didYouMean ? 'Did you mean' : 'Searches'}
            className='divide-y'
          >
            {searches.map(line)}
          </div>
        )}
        {products.length > 0 && (
          <div role='group' aria-label='Products' className='divide-y'>
            <p aria-hidden='true' className='pt-3 pb-1 font-bold'>
              Products
            </p>
            {products.map(line)}
          </div>
        )}
        <div role='group' aria-label='All results' className='border-t'>
          {options.filter(({ kind }) => kind === 'all').map(line)}
        </div>
      </div>
    </>
  );
}
