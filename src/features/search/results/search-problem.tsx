'use client';

import { Button } from '@kiranamart/ui-web';
import { useRouter } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';
import { CategoryGrid } from '@/features/catalog/components/category-grid';
import { ShopMessage } from '@/features/catalog/components/shop-message';
import type { MenuCategory } from '@/lib/shop/types';

/**
 * The search failed or was asked too often. The words stay in the field and the address, and the
 * categories (another call) still lead somewhere.
 */
export function SearchProblem({
  waitSeconds = 0,
  categories
}: {
  /** After too many searches: seconds until the button works again. */
  waitSeconds?: number;
  categories: MenuCategory[];
}) {
  const router = useRouter();
  const [retrying, startRetry] = useTransition();
  const [left, setLeft] = useState(waitSeconds);
  useEffect(() => {
    if (left <= 0) return;
    const timer = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(timer);
  }, [left]);

  return (
    <>
      <div role='alert' className='pt-6'>
        <ShopMessage
          title={waitSeconds > 0 ? 'That was very quick' : "Search isn't working right now"}
          action={
            <Button
              type='button'
              className='h-11 px-6'
              disabled={left > 0 || retrying}
              onClick={() => startRetry(() => router.refresh())}
            >
              {/* Not read out every second. */}
              Try again{left > 0 && <span aria-hidden='true'> in {left} s</span>}
            </Button>
          }
        >
          {waitSeconds > 0
            ? `Too many searches in a short time. Please wait ${waitSeconds} seconds and try again.`
            : 'Check your internet and try again. The categories still work.'}
        </ShopMessage>
      </div>
      <div className='mx-auto max-w-6xl px-4 pb-6'>
        <CategoryGrid categories={categories} />
      </div>
    </>
  );
}
