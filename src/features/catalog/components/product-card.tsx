import { cn } from '@kiranamart/ui-web';
import { productPath } from '@/lib/shop/paths';
import { shownSize, sizeText, vendorLine } from '@/lib/shop/product';
import type { ShopProduct } from '@/lib/shop/types';
import { ShopLink } from '../navigation/shop-link';
import { AddButton } from './add-button';
import { DiscountBadge } from './discount-badge';
import { FoodMark } from './food-mark';
import { Price } from './price';
import { ShopImage } from './shop-image';

/** One product in a row, a list or search results. Shows one size; the others are behind Add. */
export function ProductCard({ product, sizes }: { product: ShopProduct; sizes: string }) {
  const size = shownSize(product);
  const vendor = vendorLine(product);
  const href = productPath(product.slug);
  const to = {
    kind: 'product',
    preview: { name: product.name, image: product.image }
  } as const;
  return (
    <article className='flex h-full flex-col gap-1.5 rounded-xl border p-2.5'>
      {/* The name below is the same link, so this one is left out for keyboards and screen readers. */}
      <ShopLink href={href} to={to} tabIndex={-1} aria-hidden='true' className='relative'>
        <ShopImage
          image={product.image}
          sizes={sizes}
          decorative
          className={cn('w-full', !product.in_stock && 'opacity-50')}
        />
        {product.in_stock && size && (
          <DiscountBadge
            percent={size.seller.off_percent}
            className='absolute top-0 left-0 rounded-tr-none rounded-bl-none'
          />
        )}
      </ShopLink>
      <div className='flex items-start gap-1.5'>
        <h3 className='min-w-0 flex-1 text-sm leading-snug font-semibold wrap-break-word'>
          <ShopLink
            href={href}
            to={to}
            className='focus-visible:ring-ring/50 rounded outline-none hover:underline focus-visible:ring-3'
          >
            {product.name}
          </ShopLink>
        </h3>
        <FoodMark type={product.food_type} className='mt-0.5' />
      </div>
      {size && <p className='text-muted-foreground text-xs'>{sizeText(size)}</p>}
      {vendor && <p className='text-xs font-medium'>{vendor}</p>}
      <div className='mt-auto flex flex-col gap-2 pt-1'>
        {size && <Price paise={size.seller.price_paise} mrpPaise={size.mrp_paise} />}
        <AddButton product={product} />
      </div>
    </article>
  );
}
