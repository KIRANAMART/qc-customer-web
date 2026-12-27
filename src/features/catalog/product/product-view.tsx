'use client';

import { categoryPath } from '@/lib/shop/paths';
import { FOOD_TYPES, sizeText } from '@/lib/shop/product';
import type { ProductPage } from '@/lib/shop/types';
import { Breadcrumb } from '../components/breadcrumb';
import { FoodMark } from '../components/food-mark';
import { PageBar } from '../components/page-bar';
import { ProductRail } from '../components/product-rail';
import { ShopLink } from '../navigation/shop-link';
import { AvailabilityNote } from './availability-note';
import { BuyButton } from './buy-button';
import { Gallery } from './gallery';
import { PriceBlock } from './price-block';
import { ProductDetails } from './product-details';
import { ReturnsNote } from './returns-note';
import { SellerCard } from './seller-card';
import { SizePicker } from './size-picker';
import { useProductChoice } from './use-product-choice';

/** Product page (wireframe CAT-W5.3): pictures, size, price, seller, similar, details, returns. */
export function ProductView({ product }: { product: ProductPage }) {
  const { size, offer, chooseSize, chooseSeller } = useProductChoice(product);
  const category = product.category_path.at(-1);
  const canBuy = product.availability === 'in_stock';
  // Pictures of the chosen size first, then the ones for all sizes.
  const images = [
    ...product.images.filter((entry) => size && entry.size_id === size.id),
    ...product.images.filter((entry) => entry.size_id === null)
  ].map((entry) => entry.image);

  return (
    <article>
      <PageBar
        title={category?.name ?? 'Product'}
        parent={category ? categoryPath(category.slug) : '/'}
      />
      <div className='mx-auto flex max-w-6xl flex-col gap-7 px-4 py-4 sm:py-5'>
        <div className='flex flex-col gap-4'>
          <Breadcrumb steps={product.category_path} />
          <div className='grid items-start gap-5 sm:grid-cols-2 sm:gap-10 lg:grid-cols-[440px_1fr]'>
            <Gallery
              key={images[0]?.sizes.full}
              images={images}
              faded={product.availability === 'sold_out'}
            />
            <div className='flex min-w-0 flex-col gap-4 sm:max-w-[420px]'>
              <div className='flex flex-col items-start gap-1'>
                {product.brand && category && (
                  <ShopLink
                    href={`${categoryPath(category.slug)}?brand=${product.brand.id}`}
                    to={{ kind: 'category', slug: category.slug }}
                    className='text-primary flex min-h-6 items-center text-sm font-semibold underline underline-offset-4'
                  >
                    {product.brand.name}
                  </ShopLink>
                )}
                <h1 className='text-2xl leading-tight font-bold wrap-break-word sm:text-3xl'>
                  {product.name}
                  {size && `, ${sizeText(size)}`}
                </h1>
                {product.food_type && FOOD_TYPES[product.food_type] && (
                  <p className='flex items-center gap-2 text-sm'>
                    <span aria-hidden='true' className='flex'>
                      <FoodMark type={product.food_type} />
                    </span>
                    {FOOD_TYPES[product.food_type]}
                  </p>
                )}
              </div>
              <AvailabilityNote product={product} />
              {size && offer && (
                <>
                  <SizePicker sizes={product.sizes} chosen={size} onChoose={chooseSize} />
                  <PriceBlock offer={offer} mrpPaise={size.mrp_paise} />
                  <div className='hidden sm:block'>
                    <BuyButton size={size} offer={offer} />
                  </div>
                  {size.in_stock && (
                    <SellerCard
                      size={size}
                      offer={offer}
                      place={product.place}
                      onChoose={chooseSeller}
                    />
                  )}
                  {product.sold_as === 'loose' && (
                    <p className='text-muted-foreground text-sm'>
                      Sold loose. We weigh it for you.
                    </p>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
        {product.similar.length > 0 && (
          <ProductRail
            title={canBuy ? 'Similar products' : 'You can get these now'}
            products={product.similar}
          />
        )}
        <ProductDetails product={product} size={size} />
        <ReturnsNote />
      </div>
      {size && offer && (
        <div className='bg-background sticky bottom-0 border-t px-4 py-2.5 sm:hidden'>
          <BuyButton size={size} offer={offer} />
        </div>
      )}
    </article>
  );
}
