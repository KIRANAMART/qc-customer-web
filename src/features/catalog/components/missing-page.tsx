import { buttonVariants } from '@kiranamart/ui-web';
import Link from 'next/link';
import { loadMainCategories } from '@/lib/shop/load';
import { CategoryGrid } from './category-grid';
import { ShopMessage } from './shop-message';

/** 404 of a category or product, with the categories to go on. */
export async function MissingPage({ title, text }: { title: string; text: string }) {
  const categories = await loadMainCategories();
  return (
    <div className='mx-auto max-w-6xl px-4 pb-8'>
      <ShopMessage
        title={title}
        action={
          <Link href='/' className={buttonVariants({ className: 'h-11 px-6' })}>
            Go to the shop
          </Link>
        }
      >
        {text}
      </ShopMessage>
      <CategoryGrid categories={categories} />
    </div>
  );
}
