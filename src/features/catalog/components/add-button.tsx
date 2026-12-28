'use client';

import { Button } from '@kiranamart/ui-web';
import { useState } from 'react';
import type { OfferPrice } from '@/lib/prices/types';
import { shownSize, sizeText } from '@/lib/shop/product';
import type { ShopProduct, ShopSize } from '@/lib/shop/types';
import { useAddToCart } from '../hooks/use-add-to-cart';
import { SizeSheet } from './size-sheet';

const LOOK = 'text-primary border-primary h-11 w-full font-bold sm:h-10';

/** Adds one size, or says that it is sold out or has no price. */
export function AddSizeButton({
  size,
  price,
  name
}: {
  size: ShopSize;
  price: OfferPrice | null;
  name: string;
}) {
  const add = useAddToCart();
  if (!size.in_stock) return <NotNow why='Out of stock' name={name} />;
  if (!price) return <NotNow why='No price now' name={name} />;
  return (
    <Button
      type='button'
      variant='outline'
      className={LOOK}
      onClick={() =>
        add({ sizeId: size.id, listingId: size.seller.listing_id, pricePaise: price.price_paise })
      }
    >
      Add <span className='sr-only'>{name}</span>
    </Button>
  );
}

/** Button of a card: with more than one size it opens the sizes first. */
export function AddButton({ product }: { product: ShopProduct }) {
  const [choosing, setChoosing] = useState(false);
  const size = shownSize(product);
  if (!size || !product.in_stock) return <NotNow why='Out of stock' name={product.name} />;
  if (!size.seller.price) return <NotNow why='No price now' name={product.name} />;
  if (product.sizes.length === 1) {
    return (
      <AddSizeButton
        size={size}
        price={size.seller.price}
        name={`${product.name}, ${sizeText(size)}`}
      />
    );
  }
  return (
    <>
      <Button
        type='button'
        variant='outline'
        className={LOOK}
        aria-haspopup='dialog'
        onClick={() => setChoosing(true)}
      >
        Add, {product.sizes.length} sizes <span className='sr-only'>of {product.name}</span>
      </Button>
      <SizeSheet product={product} open={choosing} onOpenChange={setChoosing} />
    </>
  );
}

function NotNow({ why, name }: { why: string; name: string }) {
  return (
    <Button type='button' variant='outline' className='bg-muted h-11 w-full sm:h-10' disabled>
      {why}
      <span className='sr-only'>: {name}</span>
    </Button>
  );
}
