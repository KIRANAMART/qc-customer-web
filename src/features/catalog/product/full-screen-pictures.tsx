'use client';

import { Button, Dialog, DialogClose, DialogContent, DialogTitle } from '@kiranamart/ui-web';
import { Icons } from '@/components/icons';
import type { ShopImage as Image } from '@/lib/shop/types';
import { ShopImage } from '../components/shop-image';
import { PictureThumbs } from './picture-thumbs';

/** One picture as large as the screen allows, to read the back of the pack. */
export function FullScreenPictures({
  images,
  index,
  open,
  onOpenChange,
  onIndex
}: {
  images: Image[];
  index: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onIndex: (index: number) => void;
}) {
  const image = images[index];
  if (!image) return null;
  const step = (by: number) => onIndex((index + by + images.length) % images.length);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className='flex h-dvh w-screen max-w-none flex-col gap-3 rounded-none p-4 sm:max-w-none'
        onKeyDown={(event) => {
          if (images.length < 2) return;
          if (event.key === 'ArrowRight') step(1);
          if (event.key === 'ArrowLeft') step(-1);
        }}
      >
        <div className='flex items-center justify-between gap-3'>
          <DialogTitle className='text-sm font-semibold'>
            {index + 1} of {images.length}: {image.alt_text}
          </DialogTitle>
          <DialogClose
            render={<Button type='button' variant='ghost' size='icon-lg' aria-label='Close' />}
          >
            <Icons.close />
          </DialogClose>
        </div>
        <div className='flex min-h-0 flex-1 items-center justify-center'>
          <ShopImage
            key={image.sizes.full}
            image={image}
            sizes='100vw'
            className='bg-background max-h-full w-full max-w-[min(100%,calc(100dvh-11rem))]'
          />
        </div>
        {images.length > 1 && (
          <PictureThumbs
            images={images}
            index={index}
            onChoose={onIndex}
            className='justify-center'
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
