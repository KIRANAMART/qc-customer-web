'use client';

import { ResponsiveSheet, SheetHeading } from '@/components/responsive-sheet';
import { unitPriceText } from '@/lib/shop/money';
import { sizeText } from '@/lib/shop/product';
import type { ShopProduct } from '@/lib/shop/types';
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
      <ul className='divide-y border-t'>
        {product.sizes.map((size) => (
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
              <Price paise={size.seller.price_paise} mrpPaise={size.mrp_paise} />
              {size.seller.unit_price && (
                <p className='text-muted-foreground text-xs'>{unitPriceText(size.seller)}</p>
              )}
            </div>
            <div className='w-28 shrink-0'>
              <AddSizeButton size={size} name={`${product.name}, ${sizeText(size)}`} />
            </div>
          </li>
        ))}
      </ul>
    </ResponsiveSheet>
  );
}
