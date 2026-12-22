import { Button, Input } from '@kiranamart/ui-web';
import { useRef } from 'react';
import { Icons } from '@/components/icons';

export function PlaceSearchField({
  value,
  onChange
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className='relative'>
      <Icons.search className='text-muted-foreground pointer-events-none absolute top-3 left-3' />
      <Input
        ref={input}
        aria-label='Search area, street or building'
        placeholder='Search area, street or building'
        autoComplete='off'
        enterKeyHint='search'
        maxLength={100}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className='h-11 pr-11 pl-10'
      />
      {value && (
        <Button
          type='button'
          variant='ghost'
          size='icon-lg'
          aria-label='Clear search'
          className='absolute top-1 right-1'
          onClick={() => {
            onChange('');
            input.current?.focus();
          }}
        >
          <Icons.close className='size-4' />
        </Button>
      )}
    </div>
  );
}
