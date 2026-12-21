'use client';

import { Button, Input } from '@kiranamart/ui-web';
import { useState } from 'react';

/**
 * Password box with a Show/Hide toggle. The toggle's name is "Show"/"Hide" on purpose: a name
 * containing "password" would make getByLabel('Password') match two elements (KAN-164 lesson).
 */
export function PasswordInput(props: Omit<React.ComponentProps<typeof Input>, 'type'>) {
  const [visible, setVisible] = useState(false);
  return (
    <div className='relative'>
      <Input {...props} type={visible ? 'text' : 'password'} className='pr-16' />
      <Button
        type='button'
        variant='ghost'
        size='sm'
        className='absolute top-1/2 right-1 -translate-y-1/2'
        aria-pressed={visible}
        onClick={() => setVisible((v) => !v)}
      >
        {visible ? 'Hide' : 'Show'}
      </Button>
    </div>
  );
}
