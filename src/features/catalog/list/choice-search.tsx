'use client';

import { Input } from '@kiranamart/ui-web';
import { useState } from 'react';
import { FilterRow } from './filter-row';

export interface Choice {
  value: string;
  label: string;
  count: number;
}

/** A long list of choices (all brands, all countries) with a field to search in it. */
export function ChoiceSearch({
  placeholder,
  choices,
  chosen,
  onToggle,
  note
}: {
  placeholder: string;
  choices: Choice[];
  chosen: string[];
  onToggle: (value: string) => void;
  note?: string;
}) {
  const [text, setText] = useState('');
  const wanted = text.trim().toLowerCase();
  const found = choices.filter(({ label }) => label.toLowerCase().includes(wanted));
  return (
    <div className='flex flex-col gap-2 pt-2'>
      <Input
        type='search'
        aria-label={placeholder}
        placeholder={placeholder}
        className='h-11 text-base'
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      {found.map(({ value, label, count }) => (
        <FilterRow
          key={value}
          label={label}
          count={count}
          checked={chosen.includes(value)}
          onChange={() => onToggle(value)}
        />
      ))}
      {found.length === 0 && (
        <p role='status' className='text-muted-foreground py-3 text-sm'>
          Nothing found for &quot;{text.trim()}&quot;.
        </p>
      )}
      {note && <p className='text-muted-foreground text-xs'>{note}</p>}
    </div>
  );
}
