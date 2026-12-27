'use client';

import { Button } from '@kiranamart/ui-web';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Icons } from '@/components/icons';
import { categoryPath } from '@/lib/shop/paths';
import type { ShopProduct } from '@/lib/shop/types';
import { ShopLink } from '../navigation/shop-link';
import { ProductCard } from './product-card';

/** A row of cards: swipe on the phone, arrows on the desktop. It never slides by itself. */
export function ProductRail({
  title,
  products,
  categorySlug
}: {
  title: string;
  products: ShopProduct[];
  /** Adds "See all". */
  categorySlug?: string;
}) {
  const headingId = useId();
  const list = useRef<HTMLUListElement>(null);
  const [ends, setEnds] = useState({ start: true, end: true });

  const measure = useCallback(() => {
    const el = list.current;
    if (!el) return;
    const start = el.scrollLeft <= 1;
    const end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 1;
    setEnds((old) => (old.start === start && old.end === end ? old : { start, end }));
  }, []);

  useEffect(() => {
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [measure, products]);

  const slide = (direction: 1 | -1) => {
    const el = list.current;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el?.scrollBy({ left: direction * el.clientWidth * 0.9, behavior: calm ? 'auto' : 'smooth' });
  };

  return (
    <section aria-labelledby={headingId} className='flex min-w-0 flex-col gap-2.5'>
      <div className='flex min-h-9 items-center justify-between gap-3'>
        <h2 id={headingId} className='text-lg leading-tight font-bold sm:text-xl'>
          {title}
        </h2>
        <div className='flex shrink-0 items-center gap-2'>
          {categorySlug && (
            <ShopLink
              href={categoryPath(categorySlug)}
              to={{ kind: 'category', slug: categorySlug }}
              className='text-primary flex min-h-11 items-center text-sm font-semibold underline underline-offset-4'
            >
              See all <span className='sr-only'>{title}</span>
            </ShopLink>
          )}
          {!(ends.start && ends.end) && (
            <div className='hidden gap-2 sm:flex'>
              <Button
                type='button'
                variant='outline'
                size='icon-lg'
                className='rounded-full'
                aria-label={`Previous in ${title}`}
                disabled={ends.start}
                onClick={() => slide(-1)}
              >
                <Icons.back />
              </Button>
              <Button
                type='button'
                variant='outline'
                size='icon-lg'
                className='rounded-full'
                aria-label={`Next in ${title}`}
                disabled={ends.end}
                onClick={() => slide(1)}
              >
                <Icons.next />
              </Button>
            </div>
          )}
        </div>
      </div>
      <ul
        ref={list}
        onScroll={measure}
        className='relative -mx-4 flex snap-x scroll-px-4 [scrollbar-width:none] gap-2.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:scroll-px-0 sm:gap-3 sm:px-0'
      >
        {products.map((product) => (
          <li key={product.id} className='w-[142px] shrink-0 snap-start sm:w-[172px]'>
            <ProductCard product={product} sizes='(min-width: 640px) 150px, 120px' />
          </li>
        ))}
      </ul>
    </section>
  );
}
