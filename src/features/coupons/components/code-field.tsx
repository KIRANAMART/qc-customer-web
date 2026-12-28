'use client';

import { Button, Field, FieldDescription, FieldError, FieldLabel, Input } from '@kiranamart/ui-web';
import { useId, useState } from 'react';
import { cleanCode } from '@/lib/coupons/code';

/** Finds coupons that are not in the list too. Enter does the same as Use. */
export function CodeField({
  error,
  hint,
  checking,
  locked,
  blocked,
  onUse,
  onType
}: {
  error: string | null;
  hint: string | null;
  checking: boolean;
  locked: boolean;
  /** Too many wrong codes. */
  blocked: boolean;
  onUse: (code: string) => void;
  onType: () => void;
}) {
  const [typed, setTyped] = useState('');
  const id = useId();
  const code = cleanCode(typed);
  const off = locked || blocked;
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (code !== '' && !off) onUse(code);
      }}
    >
      <Field data-invalid={error !== null}>
        <FieldLabel htmlFor={id}>Coupon code</FieldLabel>
        <div className='flex gap-2'>
          {/* 16 px, or an iPhone zooms in. */}
          <Input
            id={id}
            value={typed}
            placeholder='Type a code'
            autoComplete='off'
            autoCapitalize='characters'
            autoCorrect='off'
            spellCheck={false}
            enterKeyHint='go'
            maxLength={40}
            className='h-11 min-w-0 flex-1 text-base md:text-base'
            readOnly={locked}
            disabled={blocked}
            aria-invalid={error !== null || undefined}
            aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
            onChange={(event) => {
              setTyped(event.target.value);
              onType();
            }}
          />
          <Button type='submit' className='h-11 px-5 font-bold' disabled={off || code === ''}>
            {checking ? 'Checking…' : 'Use'}
          </Button>
        </div>
        {error ? (
          <FieldError id={`${id}-error`}>{error}</FieldError>
        ) : (
          hint && <FieldDescription id={`${id}-hint`}>{hint}</FieldDescription>
        )}
      </Field>
    </form>
  );
}
