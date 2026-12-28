'use client';

import { Button, Skeleton } from '@kiranamart/ui-web';
import { FormAlert } from '@/components/form-alert';
import { ResponsiveSheet, SheetHeading } from '@/components/responsive-sheet';
import { unitPriceText } from '@/lib/shop/money';
import { MIN_OFFER_PERCENT, sizeText } from '@/lib/shop/product';
import type { ShopProduct, ShopSize } from '@/lib/shop/types';
import { useSizePrices } from '../api/use-size-prices';
import { AddSizeButton } from './add-button';
import { Price } from './price';
import { ShopImage } from './shop-image';

/** All sizes of a product. Adding one keeps the sheet open for another. */
export function SizeSheet({
  product,
  open,
  onOpenChange
}: {
  product: ShopProduct;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <ResponsiveSheet open={open} onOpenChange={onOpenChange} className='sm:max-w-[480px]'>
      <SheetHeading>{product.name}</SheetHeading>
      <Sizes product={product} />
    </ResponsiveSheet>
  );
}

/** "10% off MRP, ₹43.80 per kg" */
function offAndUnit(size: ShopSize, price: NonNullable<ShopSize['seller']['price']>): string {
  const off = price.off_percent;
  return [
    off !== null && off >= MIN_OFFER_PERCENT ? `${off}% off MRP` : null,
    unitPriceText(size.seller, price)
  ]
    .filter((part) => part !== null)
    .join(', ');
}

/** The card came with the price of one size, so the prices of all are asked for here. */
function Sizes({ product }: { product: ShopProduct }) {
  const prices = useSizePrices(product.sizes.map(({ id }) => id));
  return (
    <>
      {prices.isError && (
        <FormAlert className='flex items-center justify-between gap-3'>
          <span>The prices could not be loaded.</span>
          <Button
            type='button'
            variant='outline'
            className='text-foreground h-11'
            onClick={() => void prices.refetch()}
          >
            Try again
          </Button>
        </FormAlert>
      )}
      <ul className='divide-y border-t'>
        {product.sizes.map((size) => {
          const price = prices.data?.(size.id, size.seller.listing_id) ?? null;
          return (
            <li key={size.id} className='flex items-center gap-3 py-3'>
              <ShopImage
                image={product.image}
                sizes='56px'
                decorative
                small
                className={size.in_stock ? 'w-14 shrink-0' : 'w-14 shrink-0 opacity-50'}
              />
              <div className='min-w-0 flex-1'>
                <p className='font-semibold'>{sizeText(size)}</p>
                {price && <Price price={price} />}
                {price && (
                  <p className='text-muted-foreground text-xs empty:hidden'>
                    {offAndUnit(size, price)}
                  </p>
                )}
                {prices.isPending && (
                  <div
                    role='status'
                    aria-label='Loading the price'
                    className='flex min-h-13 flex-col gap-2 pt-1'
                  >
                    <Skeleton className='h-4 w-20' />
                    <Skeleton className='h-3 w-28' />
                  </div>
                )}
              </div>
              <div className='w-28 shrink-0'>
                <AddSizeButton
                  size={size}
                  price={price}
                  name={`${product.name}, ${sizeText(size)}`}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
