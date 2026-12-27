'use client';

import { cn } from '@kiranamart/ui-web';
import { useCallback, useState } from 'react';
import { Icons } from '@/components/icons';
import type { ShopImage as Image } from '@/lib/shop/types';

/**
 * A square photo on the grey tile of the shop. The storage has three ready WebP sizes, so this is a
 * plain <img>: next/image would only make them again on our server.
 */
export function ShopImage({
  image,
  sizes,
  first = false,
  decorative = false,
  small = false,
  className
}: {
  image: Image | null;
  /** Width on the page: "(min-width: 640px) 172px, 142px". */
  sizes: string;
  /** The main picture of the page: load it first. All others load when they come into view. */
  first?: boolean;
  /** The text next to it says the same. */
  decorative?: boolean;
  /** No text when the picture is missing. */
  small?: boolean;
  className?: string;
}) {
  const [failed, setFailed] = useState<string | null>(null);
  const url = image?.sizes.card ?? null;
  // The picture may have failed before React was there to hear it.
  const check = useCallback((img: HTMLImageElement | null) => {
    if (img?.complete && img.naturalWidth === 0 && img.currentSrc) setFailed(img.dataset.url ?? '');
  }, []);
  const box = cn('bg-muted flex aspect-square items-center justify-center rounded-lg', className);

  if (!image || !url || failed === url) {
    return (
      <span className={cn(box, 'text-muted-foreground flex-col gap-1 text-xs')}>
        <Icons.picture className={small ? 'size-5' : 'size-8'} />
        {!small && 'No picture yet'}
      </span>
    );
  }
  const { thumb, card, full } = image.sizes;
  return (
    <span className={box}>
      {/* oxlint-disable-next-line nextjs/no-img-element -- ready sizes from the storage, see above */}
      <img
        ref={check}
        data-url={url}
        src={card}
        srcSet={thumb === full ? undefined : `${thumb} 160w, ${card} 480w, ${full} 1200w`}
        sizes={sizes}
        alt={decorative ? '' : image.alt_text}
        width={480}
        height={480}
        loading={first ? 'eager' : 'lazy'}
        fetchPriority={first ? 'high' : 'auto'}
        decoding='async'
        className='size-full rounded-[inherit] object-contain'
        onError={() => setFailed(url)}
      />
    </span>
  );
}
