'use client';

import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerTitle,
  cn
} from '@kiranamart/ui-web';
import { createContext, useContext, type ReactNode } from 'react';
import { useMediaQuery } from '@/hooks/use-media-query';
import { Icons } from './icons';

const DesktopContext = createContext(false);

/**
 * Bottom sheet below 640 px, dialog above (STR-W4). Content is mounted only while open, so every
 * opening starts fresh. Start the content with a SheetHeading.
 */
export function ResponsiveSheet({
  open,
  onOpenChange,
  className,
  children
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Width on desktop, e.g. "sm:max-w-[520px]". */
  className?: string;
  children: ReactNode;
}) {
  const desktop = useMediaQuery('(min-width: 640px)');
  return (
    <DesktopContext value={desktop}>
      {desktop ? (
        <Dialog open={open} onOpenChange={onOpenChange}>
          <DialogContent
            showCloseButton={false}
            className={cn('max-h-[92dvh] overflow-y-auto p-5', className)}
          >
            {open && children}
          </DialogContent>
        </Dialog>
      ) : (
        <Drawer open={open} onOpenChange={onOpenChange}>
          <DrawerContent>
            <div className='flex flex-col gap-4 overflow-y-auto p-5'>{open && children}</div>
          </DrawerContent>
        </Drawer>
      )}
    </DesktopContext>
  );
}

/** Title row: optional back arrow, title, close button. Names the dialog for screen readers. */
export function SheetHeading({ children, onBack }: { children: ReactNode; onBack?: () => void }) {
  const desktop = useContext(DesktopContext);
  const Title = desktop ? DialogTitle : DrawerTitle;
  const Close = desktop ? DialogClose : DrawerClose;
  return (
    <div className='flex min-h-9 items-center gap-1'>
      {onBack && (
        <Button
          type='button'
          variant='ghost'
          size='icon-lg'
          aria-label='Back'
          className='-ml-2'
          onClick={onBack}
        >
          <Icons.back />
        </Button>
      )}
      <Title className='flex-1 text-lg leading-snug font-bold'>{children}</Title>
      <Close
        render={
          <Button
            type='button'
            variant='ghost'
            size='icon-lg'
            aria-label='Close'
            className='-mr-2'
          />
        }
      >
        <Icons.close />
      </Close>
    </div>
  );
}
