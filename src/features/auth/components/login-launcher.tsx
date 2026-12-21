'use client';

import {
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  Drawer,
  DrawerContent,
  DrawerTitle
} from '@kiranamart/ui-web';
import { usePathname, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useMediaQuery } from '../hooks/use-media-query';
import { LoginFlow } from './login-flow';

/**
 * Header "Login" button (W5.1): a bottom sheet on phones, a 420 px dialog on desktop, over the
 * current page. Closing keeps the guest cart; after login the customer stays on this page.
 */
export function LoginLauncher() {
  const [open, setOpen] = useState(false);
  const desktop = useMediaQuery('(min-width: 640px)');
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const next = search ? `${pathname}?${search}` : pathname;
  const flow = <LoginFlow next={next} onDone={() => setOpen(false)} />;

  return (
    <>
      <Button variant='outline' onClick={() => setOpen(true)}>
        Login
      </Button>
      {desktop ? (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className='sm:max-w-[420px]'>
            <DialogTitle className='sr-only'>Log in</DialogTitle>
            {open && flow}
          </DialogContent>
        </Dialog>
      ) : (
        <Drawer open={open} onOpenChange={setOpen}>
          <DrawerContent>
            <DrawerTitle className='sr-only'>Log in</DrawerTitle>
            <div className='overflow-y-auto px-4 pt-2 pb-6'>{open && flow}</div>
          </DrawerContent>
        </Drawer>
      )}
    </>
  );
}
