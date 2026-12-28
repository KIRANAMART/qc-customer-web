'use client';

import { Button } from '@kiranamart/ui-web';
import { useLocation } from '@/features/location/components/location-provider';
import { hasStore } from '@/lib/location/types';
import type { Offer, SizeWithSellers } from '@/lib/shop/types';
import { useAddToCart } from '../hooks/use-add-to-cart';

/** Main button of the product page. It says before the tap that a location is needed. */
export function BuyButton({ size, offer }: { size: SizeWithSellers; offer: Offer }) {
  const add = useAddToCart();
  const { location } = useLocation();
  if (!size.in_stock) {
    return (
      <Button type='button' variant='outline' className='bg-muted h-12 w-full' disabled>
        Out of stock
      </Button>
    );
  }
  const { price } = offer;
  if (!price) {
    return (
      <Button type='button' variant='outline' className='bg-muted h-12 w-full' disabled>
        No price right now
      </Button>
    );
  }
  const text = !location
    ? 'Set location to add'
    : hasStore(location.delivery)
      ? 'Add to cart'
      : 'Change location to add';
  return (
    <Button
      type='button'
      className='h-12 w-full font-bold'
      onClick={() =>
        add({ sizeId: size.id, listingId: offer.listing_id, pricePaise: price.price_paise })
      }
    >
      {text}
    </Button>
  );
}
