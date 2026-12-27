'use client';

import { Button, cn } from '@kiranamart/ui-web';
import { useId, useState } from 'react';
import { FormAlert } from '@/components/form-alert';
import { sizeText } from '@/lib/shop/product';
import type { ProductPage, SizeWithSellers } from '@/lib/shop/types';
import { Facts, type Fact } from './facts';

const MAKER = { manufacturer: 'Made by', packer: 'Packed by', importer: 'Imported by' } as const;

/**
 * What is printed on the pack. On the phone the long part is folded, but always in the HTML: the law
 * wants it on the page and search engines read it.
 */
export function ProductDetails({
  product,
  size
}: {
  product: ProductPage;
  size: SizeWithSellers | undefined;
}) {
  const { label, medicine } = product;
  const [open, setOpen] = useState(medicine);
  const moreId = useId();

  const always: Fact[] = [
    // The veg sign is next to the name already.
    ...product.details
      .filter(({ code }) => code !== 'food_type')
      .map(({ name, display }): Fact => [name, display]),
    ['Net quantity', size && sizeText(size)]
  ];
  const more: Fact[] = label
    ? [
        [medicine ? 'Contains' : 'Ingredients', label.ingredients],
        ['Nutrition', label.nutrition],
        [MAKER[label.role ?? 'manufacturer'], label.maker],
        ['Imported by', label.role === 'importer' ? null : label.importer],
        ['FSSAI licence', label.fssai],
        ['Customer care of the maker', label.care]
      ]
    : [];
  const hasMore = more.some(([, value]) => value);

  return (
    <section aria-labelledby='product-details' className='flex flex-col gap-3'>
      <h2 id='product-details' className='text-lg font-bold sm:text-xl'>
        Product details
      </h2>
      {medicine && (
        <FormAlert tone='warning'>
          Read the leaflet before use. Ask a doctor if it does not get better, or if you are
          pregnant.
        </FormAlert>
      )}
      {product.description && <p className='whitespace-pre-line'>{product.description}</p>}
      <div className='grid items-start gap-x-10 sm:grid-cols-2'>
        <Facts facts={always} />
        {hasMore && (
          <div id={moreId} className={cn(!open && 'max-sm:hidden')}>
            <Facts facts={more} />
          </div>
        )}
      </div>
      {hasMore && (
        <Button
          type='button'
          variant='link'
          className='h-11 self-start px-0 sm:hidden'
          aria-expanded={open}
          aria-controls={moreId}
          onClick={() => setOpen(!open)}
        >
          {open ? 'Show less' : 'Ingredients, maker and more'}
        </Button>
      )}
      {label && (
        <p className='text-muted-foreground text-xs'>
          Always read the label on the pack. The maker may change it.
        </p>
      )}
    </section>
  );
}
