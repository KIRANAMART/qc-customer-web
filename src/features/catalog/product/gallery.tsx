'use client';

import { cn } from '@kiranamart/ui-web';
import { useRef, useState } from 'react';
import type { ShopImage as Image } from '@/lib/shop/types';
import { ShopImage } from '../components/shop-image';
import { FullScreenPictures } from './full-screen-pictures';
import { PictureThumbs } from './picture-thumbs';

/** Pictures of the product: swipe on the phone, small ones below on the desktop, tap for full screen. */
export function Gallery({ images, faded }: { images: Image[]; faded: boolean }) {
  const strip = useRef<HTMLUListElement>(null);
  const [index, setIndex] = useState(0);
  const [large, setLarge] = useState(false);

  const show = (next: number) => {
    setIndex(next);
    strip.current?.scrollTo({ left: next * strip.current.clientWidth });
  };

  if (images.length === 0) {
    return <ShopImage image={null} sizes='440px' className='w-full rounded-xl' />;
  }
  return (
    <div className='flex min-w-0 flex-col gap-3'>
      <div className='relative'>
        <ul
          ref={strip}
          aria-label='Pictures'
          className='relative flex snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto rounded-xl'
          onScroll={(event) => {
            const { scrollLeft, clientWidth } = event.currentTarget;
            if (clientWidth > 0) setIndex(Math.round(scrollLeft / clientWidth));
          }}
        >
          {images.map((image, i) => (
            <li key={image.sizes.full} className='w-full shrink-0 snap-start'>
              <button
                type='button'
                aria-label={`Open picture ${i + 1} of ${images.length}: ${image.alt_text}`}
                className='focus-visible:ring-ring/50 block w-full cursor-zoom-in rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-inset'
                onClick={() => {
                  setIndex(i);
                  setLarge(true);
                }}
              >
                <ShopImage
                  image={image}
                  sizes='(min-width: 1024px) 440px, (min-width: 640px) 45vw, 92vw'
                  first={i === 0}
                  className={cn('w-full rounded-xl', faded && 'opacity-50')}
                />
              </button>
            </li>
          ))}
        </ul>
        {images.length > 1 && (
          <span
            aria-hidden='true'
            className='bg-foreground text-background pointer-events-none absolute right-3 bottom-3 rounded-full px-2.5 py-1 text-xs sm:hidden'
          >
            {index + 1} of {images.length}
          </span>
        )}
      </div>
      {images.length > 1 && (
        <>
          <div aria-hidden='true' className='flex justify-center gap-1.5 sm:hidden'>
            {images.map((image, i) => (
              <span
                key={image.sizes.full}
                className={cn(
                  'h-1.5 rounded-full',
                  i === index ? 'bg-primary w-5' : 'bg-muted-foreground/40 w-1.5'
                )}
              />
            ))}
          </div>
          <PictureThumbs images={images} index={index} onChoose={show} className='hidden sm:flex' />
        </>
      )}
      <FullScreenPictures
        images={images}
        index={index}
        open={large}
        onOpenChange={setLarge}
        onIndex={show}
      />
    </div>
  );
}
